# Coffee Loyalty

Telegram-бот лояльности кофейни с интеграцией Quick Resto.

- [Техническое задание](docs/loyalty-bot-technical-spec.md)
- [План: этапы и задачи](docs/tasks.md)
- [Архитектура](ARCHITECTURE.md)

**Состояние:** каркас проекта и общие правила API (этап 5). В API заложены проверки состояния, в
боте — ответ на `/start`. Бизнес-логики и моделей БД пока нет.

## Запуск

Нужны Node.js 24 (≥ 24.9) и Docker.

```bash
corepack enable
pnpm install
pnpm setup:env          # создаёт .env и включает проверку коммитов
docker compose up -d    # PostgreSQL
```

Впишите в `apps/bot/.env` токен тестового бота от @BotFather (`BOT_TOKEN`).
Остальные секреты для локальной работы `pnpm setup:env` генерирует сам. Готовые
`.env` команда не меняет.

Приложения запускаются независимо, каждое в своём терминале:

```bash
pnpm dev:api
pnpm dev:bot
```

- Состояние: <http://localhost:3000/health/live>, <http://localhost:3000/health/ready>
- Swagger: <http://localhost:3000/docs>

Всё в Docker: `docker compose --profile app up --build`. Для сборки образов
нужен `pnpm-lock.yaml`, его создаёт первый `pnpm install`; файл коммитится.

## Секреты

- Рабочие значения хранятся только в `apps/api/.env` и `apps/bot/.env`. Git их
  игнорирует. Новую переменную добавляйте в `.env.example` без значения.
- Перед каждым коммитом [gitleaks](https://github.com/gitleaks/gitleaks) ищет
  секреты. Он берётся из системы (`brew install gitleaks`) или запускается в
  Docker. Если нет ни того, ни другого, коммит не пройдёт.
- Секрет попал в коммит — сначала отзовите его, затем убирайте из истории.

## CI

[GitHub Actions](.github/workflows/ci.yml) на каждый pull request и push в `main`:

- **Checks** — форматирование, сборка, линтер, типы, тесты, в том числе с
  PostgreSQL, запуск API;
- **Image** — сборка Docker-образов без публикации;
- **Secrets** — поиск секретов во всей истории git;
- **Dependency audit** — известные уязвимости production-зависимостей;
- **CI result** — общий итог, его достаточно требовать в защите ветки.

Обновления зависимостей раз в неделю предлагает Dependabot.

## Команды

| Команда | Назначение |
| --- | --- |
| `pnpm setup:env` | Создать `.env` и включить git-хук |
| `pnpm secrets:scan` | Проверить всю историю git на секреты |
| `pnpm build` | Сборка обоих приложений |
| `pnpm test` | Тесты, не требующие БД |
| `pnpm test:integration` | Тесты с PostgreSQL в отдельной базе `loyalty_test` |
| `pnpm lint` / `pnpm typecheck` | Статические проверки |
| `pnpm format` | Форматирование |
| `pnpm --filter api prisma:migrate` | Создать и применить миграцию |

Для одного приложения: `pnpm --filter api test`, `pnpm --filter bot build`.
