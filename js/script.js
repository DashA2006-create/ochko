// Словари количественных числительных. Порядок слов проверяется отдельно.
const units = { один: 1, два: 2, три: 3, четыре: 4, пять: 5, шесть: 6, семь: 7, восемь: 8, девять: 9 };
const teens = { десять: 10, одиннадцать: 11, двенадцать: 12, тринадцать: 13, четырнадцать: 14, пятнадцать: 15, шестнадцать: 16, семнадцать: 17, восемнадцать: 18, девятнадцать: 19 };
const tens = { двадцать: 20, тридцать: 30, сорок: 40, пятьдесят: 50, шестьдесят: 60, семьдесят: 70, восемьдесят: 80, девяносто: 90 };
const hundreds = { сто: 100, двести: 200, триста: 300, четыреста: 400, пятьсот: 500, шестьсот: 600, семьсот: 700, восемьсот: 800, девятьсот: 900 };
const symbols = { '+': '+', '-': '−', '*': '×', '/': '÷' };
const rangeError = 'Введите целое число от 0 до 999.';
const formatError = 'Используйте только цифры или русские числительные.';
const genericError = 'Не удалось выполнить операцию. Попробуйте ещё раз.';
const expectedErrors = new Set([
  rangeError, formatError, genericError,
  'Введите первое число.', 'Введите второе число.', 'Введите число для преобразования.',
  'Не удалось распознать число. Проверьте написание.',
  'Проверьте порядок слов в числительном.',
  'Запишите число полностью словами или цифрами.',
  'Поддерживаются только целые исходные числа.',
  'Деление на ноль невозможно. Измените второе число.'
]);

function textToNumber(value, emptyMessage = 'Введите число для преобразования.') {
  const text = value.trim().toLowerCase().replace(/\s+/g, ' ');
  if (!text) throw new Error(emptyMessage);

  // Цифровая запись: только целые неотрицательные числа.
  if (/^[+\-−]?\d+[.,]\d+$/.test(text)) {
    throw new Error('Поддерживаются только целые исходные числа.');
  }
  if (/^[\-−]\d+$/.test(text)) throw new Error(rangeError);
  if (/^\d+$/.test(text)) {
    const number = Number(text);
    if (!Number.isInteger(number) || number > 999) throw new Error(rangeError);
    return number;
  }
  if (/[а-яё]/.test(text) && /\d/.test(text) && /^[а-яё\d ]+$/.test(text)) {
    throw new Error('Запишите число полностью словами или цифрами.');
  }
  if (!/^[а-яё]+(?: [а-яё]+)*$/.test(text)) throw new Error(formatError);
  if (text === 'ноль') return 0;

  const words = text.split(' ');
  const known = { ...units, ...teens, ...tens, ...hundreds, ноль: 0 };
  if (words.some(word => /^(тысяч[аиу]?|тысяч|миллион[аов]*|миллиард[аов]*)$/.test(word))) {
    throw new Error(rangeError);
  }
  if (words.some(word => !Object.hasOwn(known, word))) {
    throw new Error('Не удалось распознать число. Проверьте написание.');
  }

  // Допустимая структура: сотни, затем 10–19 или десятки и единицы.
  let index = 0;
  let number = 0;
  if (Object.hasOwn(hundreds, words[index])) number += hundreds[words[index++]];
  if (Object.hasOwn(teens, words[index])) {
    number += teens[words[index++]];
  } else {
    if (Object.hasOwn(tens, words[index])) number += tens[words[index++]];
    if (Object.hasOwn(units, words[index])) number += units[words[index++]];
  }
  if (index !== words.length) throw new Error('Проверьте порядок слов в числительном.');
  return number;
}

// Арифметика без eval и исполнения строкового ввода.
function calculate(first, second, operation) {
  if (!Number.isFinite(first) || !Number.isFinite(second)) throw new Error(genericError);
  let result;
  switch (operation) {
    case '+': result = first + second; break;
    case '-': result = first - second; break;
    case '*': result = first * second; break;
    case '/':
      if (second === 0) throw new Error('Деление на ноль невозможно. Измените второе число.');
      result = first / second;
      break;
    default: throw new Error(genericError);
  }
  if (!Number.isFinite(result)) throw new Error(genericError);
  return result;
}

function formatNumber(number) {
  return number.toLocaleString('ru-RU', { maximumFractionDigits: 8 });
}
function formatDate(date) {
  return date.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' }) +
    ' · ' + date.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
}

const byId = id => document.getElementById(id);
const firstInput = byId('first');
const secondInput = byId('second');
const inputs = [firstInput, secondInput];
const history = [];
let mode = 'calculate';
let operation = '+';
let currentResult = null;

function clearError(input) {
  input.setAttribute('aria-invalid', 'false');
  const feedback = byId(input.id + '-feedback');
  feedback.textContent = '';
  feedback.classList.remove('error');
}

function preview(input) {
  clearError(input);
  if (!input.value.trim()) return;
  try {
    const number = textToNumber(input.value);
    byId(input.id + '-feedback').textContent = 'Распознано: ' + formatNumber(number);
  } catch (error) {
    // Во время набора неполное слово не считается пользовательской ошибкой.
    if (!expectedErrors.has(error.message)) console.error(error);
  }
}

function resetResult() {
  currentResult = null;
  byId('result-state').textContent = 'Ожидание';
  byId('result-state').className = 'state';
  byId('expression').textContent = 'Здесь появится результат';
  byId('result-value').textContent = '—';
  byId('result-value').className = 'result-value';
  byId('result-message').textContent = 'Выполните первую операцию.';
  byId('result-message').className = 'result-message';
  byId('result-time').textContent = '';
  byId('copy-button').disabled = true;
  byId('copy-message').textContent = '';
  byId('copy-message').className = 'copy-message';
}

function showError(message, input) {
  resetResult();
  byId('result-state').textContent = 'Ошибка';
  byId('result-state').className = 'state error';
  byId('expression').textContent = 'Операция не выполнена';
  byId('result-message').textContent = message;
  byId('result-message').className = 'result-message error';
  if (input) {
    input.setAttribute('aria-invalid', 'true');
    const feedback = byId(input.id + '-feedback');
    feedback.textContent = message;
    feedback.classList.add('error');
    input.focus();
  }
}

function showResult(entry) {
  resetResult();
  currentResult = entry;
  byId('result-state').textContent = 'Готово';
  byId('result-state').className = 'state success';
  byId('expression').textContent = entry.expression + (entry.approximate ? ' ≈' : ' =');
  const value = byId('result-value');
  value.textContent = entry.display;
  value.classList.toggle('long', entry.display.length > 8);
  byId('result-message').textContent = (mode === 'convert' ? 'Преобразование выполнено' : 'Вычисление выполнено') + (entry.approximate ? ' · результат округлён' : '');
  byId('result-message').className = 'result-message success';
  byId('result-time').textContent = formatDate(entry.date);
  byId('copy-button').disabled = false;
}

function addHistory(entry) {
  history.unshift(entry);
  if (history.length > 5) history.pop();
  renderHistory();
}
function renderHistory() {
  const list = byId('history-list');
  list.replaceChildren();
  byId('history-empty').hidden = history.length > 0;
  byId('clear-history').disabled = history.length === 0;
  for (const entry of history) {
    const item = document.createElement('li');
    const row = document.createElement('div');
    row.className = 'history-row';
    const expression = document.createElement('span');
    expression.className = 'history-expression';
    expression.textContent = entry.expression + (entry.approximate ? ' ≈' : ' =');
    const value = document.createElement('span');
    value.className = 'history-value';
    value.textContent = entry.display;
    const time = document.createElement('time');
    time.className = 'history-time';
    time.dateTime = entry.date.toISOString();
    time.textContent = formatDate(entry.date);
    row.append(expression, value);
    item.append(row, time);
    list.append(item);
  }
}

// Основной обработчик: исключения преобразования и арифметики перехватываются здесь.
function handleSubmit(event) {
  event.preventDefault();
  inputs.forEach(preview);
  let problemInput = firstInput;
  try {
    const first = textToNumber(firstInput.value, mode === 'convert' ? 'Введите число для преобразования.' : 'Введите первое число.');
    let result = first;
    let expression = firstInput.value.trim().replace(/\s+/g, ' ');
    if (mode === 'calculate') {
      problemInput = secondInput;
      const second = textToNumber(secondInput.value, 'Введите второе число.');
      if (operation !== '/' || second !== 0) problemInput = null;
      result = calculate(first, second, operation);
      expression = `${formatNumber(first)} ${symbols[operation]} ${formatNumber(second)}`;
    }
    problemInput = null;
    const rounded = Number(result.toFixed(8));
    const entry = { expression, display: formatNumber(rounded), copy: String(rounded).replace('.', ','), approximate: rounded !== result, date: new Date() };
    showResult(entry);
    addHistory(entry);
  } catch (error) {
    const expected = expectedErrors.has(error.message);
    if (!expected) console.error(error);
    showError(expected ? error.message : genericError, expected ? problemInput : null);
  }
}

function selectOperation(next) {
  operation = next;
  document.querySelectorAll('[data-op]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.op === operation)));
  inputs.forEach(preview);
  resetResult();
}
function clearForm(focus = true) {
  inputs.forEach(input => { input.value = ''; clearError(input); });
  selectOperation('+');
  if (focus) firstInput.focus();
}
function switchMode(next) {
  if (mode === next) return;
  mode = next;
  const conversion = mode === 'convert';
  document.querySelectorAll('[data-mode]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.mode === mode)));
  byId('calculation-fields').hidden = conversion;
  secondInput.disabled = conversion;
  byId('first-label').textContent = conversion ? 'Число для преобразования' : 'Первое число';
  byId('form-title').textContent = conversion ? 'Преобразование' : 'Вычисление';
  byId('form-description').textContent = conversion ? 'Запишите число словами или цифрами.' : 'Введите два числа и выберите действие.';
  byId('submit-button').firstChild.nodeValue = conversion ? 'Преобразовать ' : 'Вычислить ';
  clearForm(false);
}

async function copyResult() {
  if (!currentResult) return;
  const entry = currentResult;
  const message = byId('copy-message');
  try {
    if (!navigator.clipboard || typeof navigator.clipboard.writeText !== 'function') throw new Error('Буфер обмена недоступен');
    await navigator.clipboard.writeText(entry.copy);
    if (entry !== currentResult) return;
    message.textContent = 'Скопировано';
    message.className = 'copy-message';
  } catch (error) {
    if (entry !== currentResult) return;
    message.textContent = 'Не удалось скопировать. Выделите результат вручную.';
    message.className = 'copy-message error';
  }
}

// Связь элементов интерфейса с функциями.
byId('calculator').addEventListener('submit', handleSubmit);
inputs.forEach(input => input.addEventListener('input', () => { inputs.forEach(preview); resetResult(); }));
document.querySelectorAll('[data-op]').forEach(button => button.addEventListener('click', () => selectOperation(button.dataset.op)));
document.querySelectorAll('[data-mode]').forEach(button => button.addEventListener('click', () => switchMode(button.dataset.mode)));
byId('reset-button').addEventListener('click', () => clearForm());
byId('clear-history').addEventListener('click', () => { history.length = 0; renderHistory(); });
byId('copy-button').addEventListener('click', copyResult);
resetResult();
renderHistory();
