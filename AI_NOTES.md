# Робота з AI

## Інструменти та внесок

OpenAI Codex проаналізував завдання, написав код, SQL і тести, запускав перевірки та готував документацію. Навички Ponytail і Ponytail Review використовувалися для вибору простого рішення, перевірки коду й пошуку помилок. Зокрема, перевірка `$expand` на живому сервісі дозволила обійтися без окремих запитів для кожного товару. Таблиця та підсумки отримують один відфільтрований масив.

## Ключові інструкції

Це дослівні фрагменти одного початкового промпту.

>Develop an optimal implementation plan, carefully considering the architecture, technical decisions, potential pitfalls, and edge cases.

>Follow the principles of Clean Code, KISS, DRY, YAGNI, and Separation of Concerns (SoC).

>Actually execute the code and run tests, investigate API behavior, and validate your assumptions using the available tools rather than relying on speculation.

>Use clear and meaningful naming conventions, a logical project structure, and well-justified abstractions.

## Помилка AI, яку виявив браузерний тест

У першій версії Codex викликав `queueMicrotask(render)` з обробника події `reset`. У тесті в Edge після вибору **Seafood**, пошуку **LaX** та натискання «Скинути» поля очистилися, але таблиця все ще містила лише **Gravad lax**. Перевірка кількості рядків отримала 1 замість 77. Сума теж залишилася 286,00 USD.

У цьому сценарії перемальовування відбувалося до завершення стандартного скидання форми. Тепер кнопка послідовно викликає `filters.reset()`, а потім `render()`. Повторний запуск того самого сценарію повернув 77 рядків, 18 позицій до дозамовлення та 74 050,85 USD.
