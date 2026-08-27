#!/bin/bash
set -e

# Generate .env from Docker environment variables
cat > /var/www/html/.env <<EOF
DB_HOST=${DB_HOST:-mysql}
DB_NAME=${DB_NAME:-esports_db}
DB_USER=${DB_USER:-root}
DB_PASS=${DB_PASS:-root}
DB_CHARSET=${DB_CHARSET:-utf8mb4}
JWT_SECRET=${JWT_SECRET:-changeme}
JWT_EXPIRY=${JWT_EXPIRY:-604800}
UPLOAD_MAX_SIZE=${UPLOAD_MAX_SIZE:-5242880}
BASE_URL=${BASE_URL:-http://localhost:8080}
CORS_ORIGIN=${CORS_ORIGIN:-http://localhost:5173}
EOF

echo "Waiting for MySQL..."
until php -r "
try {
    new PDO('mysql:host=' . getenv('DB_HOST') . ';port=3306', getenv('DB_USER'), getenv('DB_PASS'));
    exit(0);
} catch (PDOException \$e) {
    exit(1);
}
" 2>/dev/null; do
    sleep 2
done
echo "MySQL is ready."

echo "Running schema.sql..."
mysql -h "$DB_HOST" -u "$DB_USER" ${DB_PASS:+-p"$DB_PASS"} "$DB_NAME" < /var/www/html/schema.sql 2>/dev/null || true

echo "Running migrate.sql..."
mysql -h "$DB_HOST" -u "$DB_USER" ${DB_PASS:+-p"$DB_PASS"} "$DB_NAME" -f < /var/www/html/migrate.sql 2>/dev/null || true

echo "Seeding admin user..."
HASH=$(php -r "echo password_hash('admin123', PASSWORD_DEFAULT);")
mysql -h "$DB_HOST" -u "$DB_USER" ${DB_PASS:+-p"$DB_PASS"} "$DB_NAME" -e "
    INSERT IGNORE INTO users (username, email, password, role) VALUES ('admin', 'admin@esports.com', '$HASH', 'admin');
" 2>/dev/null || true

echo "Backend ready."
exec "$@"
