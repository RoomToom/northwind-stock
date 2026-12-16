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

## Перевірка узгодженості JavaScript і SQL за допомогою AI

Codex додав у [tests/sql.test.mjs](tests/sql.test.mjs) тест, який порівнює результати методу `Product.needsReorder()` і третього запиту з [sql/queries.sql](sql/queries.sql). Обидві реалізації працюють з одними й тими самими сімома товарами. Тест також звіряє результат із заздалегідь визначеним списком, щоб виявити навіть однакову помилку в обох реалізаціях.

Для перевірки самого тесту Codex тимчасово додав до SQL умову `ReorderLevel > 0`. Через це з вибірки зник товар `Water`. Його залишок і поріг дорівнюють нулю, а за правилом `UnitsInStock <= ReorderLevel` він потребує дозамовлення. Усі 15 попередніх тестів пройшли, і лише новий виявив пропуск. З правильною умовою пройшли всі 16 тестів.
