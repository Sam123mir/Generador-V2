# SYNTH-GEN - Discord Account Generator Bot

<p align="center">
  <img src="https://img.shields.io/badge/Node.js-18%2B-green?style=for-the-badge&logo=node.js" alt="Node.js">
  <img src="https://img.shields.io/badge/Discord.js-v14-blue?style=for-the-badge&logo=discord" alt="Discord.js">
  <img src="https://img.shields.io/badge/Prisma-ORM-purple?style=for-the-badge&logo=prisma" alt="Prisma">
</p>

Bot profesional de generación de cuentas para Discord con sistema de planes Free/Premium/Booster, gestión de stock, llaves premium, y moderación completa.

## 🚀 Características

- **Sistema de Planes**: Free, Premium, y Booster con cooldowns diferenciados
- **Generación de Cuentas**: Autocomplete dinámico con stock en tiempo real
- **Sistema de Keys**: Generación y canje de claves premium
- **Anti-Abuso**: Detección de abuso de boost con bans automáticos
- **Moderación**: Ban, Kick, Warn, Mute con historial
- **Sorteos**: Sistema de giveaways con participación por botón
- **Plantilla Servidor**: Creación automática de estructura completa

## 📦 Instalación

### 1. Requisitos Previos

- Node.js 18+
- NPM o Yarn
- Un bot de Discord creado en [Discord Developer Portal](https://discord.com/developers/applications)

### 2. Clonar e Instalar

```bash
cd "bot gen discord"
npm install
```

### 3. Configurar Variables de Entorno

Copia `.env.example` a `.env` y configura:

```env
DISCORD_TOKEN=tu_token_aqui
CLIENT_ID=id_de_tu_bot
GUILD_ID=id_de_tu_servidor
DATABASE_URL="file:./synth-gen.db"
```

### 4. Inicializar Base de Datos

```bash
npm run db:push
```

### 5. Desplegar Comandos

```bash
npm run deploy
```

### 6. Iniciar el Bot

```bash
npm start
```

## 🛠️ Comandos Disponibles

### Usuario
| Comando | Descripción |
|---------|-------------|
| `/register` | Registrarse en el sistema |
| `/perfil` | Ver perfil de usuario |

### Generación
| Comando | Acceso | Descripción |
|---------|--------|-------------|
| `/gen` | Free+ | Generar cuenta gratuita |
| `/genp` | Premium+ | Generar cuenta premium |
| `/genb` | Booster | Generar cuenta exclusiva |

### Premium
| Comando | Acceso | Descripción |
|---------|--------|-------------|
| `/addp` | Admin | Añadir premium a usuario |
| `/removep` | Admin | Quitar premium |
| `/genk` | Admin | Generar claves premium |
| `/claim` | Todos | Reclamar clave premium |

### Stock
| Comando | Acceso | Descripción |
|---------|--------|-------------|
| `/restock` | Admin | Añadir cuentas desde archivo |

### Moderación
| Comando | Acceso | Descripción |
|---------|--------|-------------|
| `/ban` | Staff | Banear usuario |
| `/kick` | Staff | Expulsar usuario |
| `/warn` | Staff | Advertir usuario |
| `/mute` | Staff | Silenciar usuario |

### Administración
| Comando | Acceso | Descripción |
|---------|--------|-------------|
| `/grantowner` | Owner | Otorgar permisos de owner |
| `/plantilla` | Owner | Crear estructura del servidor |

### Información
| Comando | Descripción |
|---------|-------------|
| `/server` | Ver información del servidor |
| `/pingbot` | Ver latencia del bot |

### Sorteos
| Comando | Acceso | Descripción |
|---------|--------|-------------|
| `/giveaway` | Staff | Crear sorteo |

## 📁 Estructura del Proyecto

```
synth-gen/
├── prisma/
│   └── schema.prisma        # Esquema de base de datos
├── src/
│   ├── commands/            # Comandos slash
│   │   ├── admin/
│   │   ├── fun/
│   │   ├── generation/
│   │   ├── info/
│   │   ├── moderation/
│   │   ├── premium/
│   │   ├── stock/
│   │   └── user/
│   ├── events/              # Event handlers
│   ├── services/            # Lógica de negocio
│   ├── utils/               # Utilidades
│   ├── config/              # Configuración
│   ├── database/            # Cliente Prisma
│   ├── deploy-commands.js   # Script de deploy
│   └── index.js             # Entry point
├── .env.example
├── package.json
└── README.md
```

## 🔧 Configuración Post-Instalación

1. Ejecuta `/plantilla` para crear la estructura del servidor
2. Copia los IDs de roles generados al archivo `.env`
3. Reinicia el bot para cargar la nueva configuración
4. Usa `/restock` para añadir cuentas al sistema

## 📄 Licencia

MIT © SYNTH-GEN
