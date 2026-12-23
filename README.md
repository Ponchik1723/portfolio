

## Сайт-витрина и админка

- Витрина: `web/index.html` (данные из `web/data/projects.json`, docs.json, trace.json).
- Админка проектов и превью: `web/admin.html`, работает через локальный API.
- Запуск: `python tools/serve.py` → http://127.0.0.1:8765/ и http://127.0.0.1:8765/admin
- Админка: создание/редактирование/удаление/дублирование, поиск, фильтры, сортировка,
  drag-reorder, bulk-выбор, сохранённые виды, undo, экспорт/импорт JSON, загрузка превью.
- Публикация: workflow `pages.yml` деплоит `web/` в GitHub Pages (Settings → Pages → Source: GitHub Actions).
- Данные меняются только через админку/API; `projects.json.bak` хранит предыдущую версию.

## Отчёты прогонов

- Реальные отчёты: `web/reports/report.html` и `web/reports/junit.xml` (пишет `python tasks.py test`).
- До первого прогона в `web/reports/` лежит демо-образец; ссылка с витрины ведёт туда.
- Баг-репорты из junit: `python tasks.py bugs` → `cases/BUG-*.md`.
- Матрица трассировки: `python tasks.py trace` → `cases/traceability.md`.
- SmokePilot: `python tools/gen_tests.py --spec <openapi.json|url>` → `qa/test_generated.py`.
- Локальный контур baby-tracker для F-тестов: поднять приложение и задать `BABY_URL=http://127.0.0.1:8000`.
