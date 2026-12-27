# Coffee Loyalty

Telegram-бот лояльности кофейни с интеграцией Quick Resto.

- [Техническое задание](docs/loyalty-bot-technical-spec.md)
- [План: этапы и задачи](docs/tasks.md)
- [Архитектура](ARCHITECTURE.md)

**Состояние:** каркас проекта (этап 0). В API заложены проверки состояния, в
боте — ответ на `/start`. Бизнес-логики и моделей БД пока нет.

## Запуск

Нужны Node.js 24 (≥ 24.9) и Docker.

```bash
corepack enable
pnpm install
cp apps/api/.env.example apps/api/.env
cp apps/bot/.env.example apps/bot/.env   # укажите BOT_TOKEN
docker compose up -d
```

Приложения запускаются независимо, каждое в своём терминале:

```bash
pnpm dev:api
pnpm dev:bot
```

- Состояние: <http://localhost:3000/health/live>, <http://localhost:3000/health/ready>
- Swagger: <http://localhost:3000/docs>

Всё в Docker: `docker compose --profile app up --build`. Для сборки образов
нужен `pnpm-lock.yaml`, его создаёт первый `pnpm install`; файл коммитится.

## Команды

| Команда | Назначение |
| --- | --- |
| `pnpm build` | Сборка обоих приложений |
| `pnpm test` | Тесты |
| `pnpm lint` / `pnpm typecheck` | Статические проверки |
| `pnpm format` | Форматирование |
| `pnpm --filter api prisma:migrate` | Создать и применить миграцию |

Для одного приложения: `pnpm --filter api test`, `pnpm --filter bot build`.
