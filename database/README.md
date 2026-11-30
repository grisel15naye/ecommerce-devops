# Base de datos
PostgreSQL 17 conserva los datos en el volumen `pgdata` de Docker. FastAPI crea las tablas `products`, `orders`, `order_lines` y carga seis productos si el catálogo está vacío. En producción se recomienda Alembic para migraciones, credenciales secretas y backups. Los tests usan SQLite temporal; no alteran PostgreSQL.
