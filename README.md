# Passport NFT DApp (WIP)

Экспериментальное децентрализованное приложение для Linera, которое позволяет выпускать «цифровые паспорта» в формате NFT и управлять ими через веб-интерфейс.

## Что уже работает
- смарт-контракт и сервис на Rust с ABI `PassportNftAbi`;
- хранение паспортов в цепи Linera (сейчас развёрнуто на публичном тестнете Conway);
- операции `mint`, `transfer`, `addAchievement`, `addNetwork`, `increaseScore`, вызываемые через GraphQL-сервис `linera service`;
- React-фронтенд (`web-frontend/`), подключающийся к `linera service` по адресу `http://localhost:8080` (или кастомному порту).

## Как запустить локально
1. Установите Rust и Node.js (рекомендуется Node >= 18).
2. Соберите `contract` и `service` под `wasm32-unknown-unknown`, опубликуйте модуль и создайте экземпляр приложения с помощью `linera publish-module` и `linera create-application`.
3. Запустите `linera service --port 8080`, чтобы поднять GraphQL-узел кошелька.
4. В каталоге `web-frontend/` выполните `npm install`, затем `npm start`.
5. Откройте в браузере URL вида:
   ```
   http://localhost:3000/<CHAIN_ID>?app=<APP_ID>&owner=<OWNER>&port=8080
   ```
   Значения `CHAIN_ID`, `APP_ID` и `OWNER` можно получить командой `linera wallet show` и запросом `applications(chainId: ...)` к сервису.

## Планируемые улучшения
- автоматическая выдача ачивок на основе on-chain событий и временных условий;
- генерация истории паспорта через локальную LLM вместо статичной формы;
- подготовка production-сборки фронтенда и деплой.

## Статус
Проект находится в активной разработке. Контракт и UI могут меняться без сохранения обратной совместимости. Issues и pull request’ы приветствуются.
