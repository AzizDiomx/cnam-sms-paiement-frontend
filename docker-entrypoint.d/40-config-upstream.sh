#!/bin/sh
set -e

# 1. Extraction et assainissement strict des serveurs DNS (IPv4 uniquement)
RAW_RESOLVERS=$(awk '$1 == "nameserver" {print $2}' /etc/resolv.conf 2>/dev/null || true)
VALID_RESOLVERS=""

for r in $RAW_RESOLVERS; do
    # Ne conserver STRICTEMENT que les adresses IPv4 valides (4 blocs de chiffres séparés par des points)
    case "$r" in
        *[!0-9.]*) ;; # Contient des lettres, deux-points, etc. -> REJETÉ
        *.*.*.*)
            # Vérifier qu'il s'agit bien de chiffres et de points uniquement
            CLEAN_IP=$(echo "$r" | tr -cd '0-9.')
            if [ "$r" = "$CLEAN_IP" ]; then
                VALID_RESOLVERS="${VALID_RESOLVERS} ${r}"
            fi
            ;;
    esac
done

RESOLVERS=$(echo "$VALID_RESOLVERS" | xargs)

# Si aucun resolver IPv4 n'est trouvé, utiliser le DNS interne Docker standard (127.0.0.11)
if [ -z "$RESOLVERS" ]; then
    RESOLVERS="127.0.0.11"
fi

# 2. Configuration de l'URL cible du Backend NestJS
TARGET_BACKEND="${BACKEND_URL:-${BACKEND_HOST:-http://backend:3000}}"
case "$TARGET_BACKEND" in
    http://*|https://*) ;;
    *) TARGET_BACKEND="http://${TARGET_BACKEND}" ;;
esac

# 3. Injection dynamique dans le fichier de configuration Nginx
if [ -f /etc/nginx/conf.d/default.conf ]; then
    sed -i "s|resolver .* valid=30s ipv6=off;|resolver ${RESOLVERS} valid=30s ipv6=off;|g" /etc/nginx/conf.d/default.conf
    sed -i "s|set \$backend_upstream .*;|set \$backend_upstream \"${TARGET_BACKEND}\";|g" /etc/nginx/conf.d/default.conf

    # Vérification automatique de la syntaxe Nginx par sécurité
    if ! nginx -t >/dev/null 2>&1; then
        echo "[CNAM Frontend] Avertissement: syntaxe non optimale détectée, repli de sécurité sur le DNS Docker 127.0.0.11"
        sed -i "s|resolver .* valid=30s ipv6=off;|resolver 127.0.0.11 valid=30s ipv6=off;|g" /etc/nginx/conf.d/default.conf
    fi
fi

echo "[CNAM Frontend] Nginx initialise avec DNS [${RESOLVERS}] | Upstream Backend [${TARGET_BACKEND}]"
