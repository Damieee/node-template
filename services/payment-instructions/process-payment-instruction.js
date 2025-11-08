const validator = require('@app-core/validator');
const { appLogger } = require('@app-core/logger');
const { PaymentInstructionMessages } = require('@app/messages');

const inputSpec = `root {
  accounts[] {
    id string
    balance number
    currency string
  }
  instruction string
}`;

const parsedInputSpec = validator.parse(inputSpec);

const SUPPORTED_CURRENCIES = ['NGN', 'USD', 'GBP', 'GHS'];

function createEmptyParseResult(type = null) {
  return {
    type,
    amountToken: null,
    currencyToken: null,
    debitAccountId: null,
    creditAccountId: null,
    executeByToken: null,
    error: null,
  };
}

function equalsIgnoreCase(source, target) {
  if (!source || !target) return false;
  return source.toUpperCase() === target.toUpperCase();
}

function makeMissingKeywordError(keyword) {
  return {
    code: 'SY01',
    reason: `${PaymentInstructionMessages.MISSING_REQUIRED_KEYWORD}: ${keyword}`,
  };
}

function makeInvalidOrderError(detail) {
  const suffix = detail ? `: ${detail}` : '';
  return {
    code: 'SY02',
    reason: `${PaymentInstructionMessages.INVALID_KEYWORD_ORDER}${suffix}`,
  };
}

function tokenizeInstruction(value) {
  const tokens = [];
  let buffer = '';

  for (let index = 0; index < value.length; index += 1) {
    const char = value[index];
    if (char === ' ' || char === '\t' || char === '\n' || char === '\r') {
      if (buffer) {
        tokens.push(buffer);
        buffer = '';
      }
    } else {
      buffer += char;
    }
  }

  if (buffer) {
    tokens.push(buffer);
  }

  return tokens;
}

function parseDebitInstruction(tokens) {
  const result = createEmptyParseResult('DEBIT');
  let position = 1;

  if (tokens.length <= position) {
    result.error = makeMissingKeywordError('amount');
    return result;
  }

  result.amountToken = tokens[position];
  position += 1;

  if (tokens.length <= position) {
    result.error = makeMissingKeywordError('currency');
    return result;
  }

  result.currencyToken = tokens[position];
  position += 1;

  if (tokens.length <= position) {
    result.error = makeMissingKeywordError('FROM');
    return result;
  }

  if (!equalsIgnoreCase(tokens[position], 'FROM')) {
    result.error = makeInvalidOrderError('Expected "FROM" keyword after currency');
    return result;
  }

  position += 1;

  if (tokens.length <= position) {
    result.error = makeMissingKeywordError('ACCOUNT');
    return result;
  }

  if (!equalsIgnoreCase(tokens[position], 'ACCOUNT')) {
    result.error = makeInvalidOrderError('Expected "ACCOUNT" keyword after "FROM"');
    return result;
  }

  position += 1;

  if (tokens.length <= position) {
    result.error = makeMissingKeywordError('debit account identifier');
    return result;
  }

  result.debitAccountId = tokens[position];
  position += 1;

  if (tokens.length <= position) {
    result.error = makeMissingKeywordError('FOR');
    return result;
  }

  if (!equalsIgnoreCase(tokens[position], 'FOR')) {
    result.error = makeInvalidOrderError('Expected "FOR" keyword after debit account identifier');
    return result;
  }

  position += 1;

  if (tokens.length <= position) {
    result.error = makeMissingKeywordError('CREDIT');
    return result;
  }

  if (!equalsIgnoreCase(tokens[position], 'CREDIT')) {
    result.error = makeInvalidOrderError('Expected "CREDIT" keyword after "FOR"');
    return result;
  }

  position += 1;

  if (tokens.length <= position) {
    result.error = makeMissingKeywordError('TO');
    return result;
  }

  if (!equalsIgnoreCase(tokens[position], 'TO')) {
    result.error = makeInvalidOrderError('Expected "TO" keyword after "CREDIT"');
    return result;
  }

  position += 1;

  if (tokens.length <= position) {
    result.error = makeMissingKeywordError('ACCOUNT');
    return result;
  }

  if (!equalsIgnoreCase(tokens[position], 'ACCOUNT')) {
    result.error = makeInvalidOrderError('Expected "ACCOUNT" keyword after "TO"');
    return result;
  }

  position += 1;

  if (tokens.length <= position) {
    result.error = makeMissingKeywordError('credit account identifier');
    return result;
  }

  result.creditAccountId = tokens[position];
  position += 1;

  if (position < tokens.length) {
    if (!equalsIgnoreCase(tokens[position], 'ON')) {
      result.error = makeInvalidOrderError('Unexpected tokens after credit account identifier');
      return result;
    }

    position += 1;

    if (position >= tokens.length) {
      result.error = makeMissingKeywordError('execution date');
      return result;
    }

    result.executeByToken = tokens[position];
    position += 1;
  }

  if (position !== tokens.length) {
    result.error = makeInvalidOrderError('Unexpected tokens at the end of instruction');
  }

  return result;
}

function parseCreditInstruction(tokens) {
  const result = createEmptyParseResult('CREDIT');
  let position = 1;

  if (tokens.length <= position) {
    result.error = makeMissingKeywordError('amount');
    return result;
  }

  result.amountToken = tokens[position];
  position += 1;

  if (tokens.length <= position) {
    result.error = makeMissingKeywordError('currency');
    return result;
  }

  result.currencyToken = tokens[position];
  position += 1;

  if (tokens.length <= position) {
    result.error = makeMissingKeywordError('TO');
    return result;
  }

  if (!equalsIgnoreCase(tokens[position], 'TO')) {
    result.error = makeInvalidOrderError('Expected "TO" keyword after currency');
    return result;
  }

  position += 1;

  if (tokens.length <= position) {
    result.error = makeMissingKeywordError('ACCOUNT');
    return result;
  }

  if (!equalsIgnoreCase(tokens[position], 'ACCOUNT')) {
    result.error = makeInvalidOrderError('Expected "ACCOUNT" keyword after "TO"');
    return result;
  }

  position += 1;

  if (tokens.length <= position) {
    result.error = makeMissingKeywordError('credit account identifier');
    return result;
  }

  result.creditAccountId = tokens[position];
  position += 1;

  if (tokens.length <= position) {
    result.error = makeMissingKeywordError('FOR');
    return result;
  }

  if (!equalsIgnoreCase(tokens[position], 'FOR')) {
    result.error = makeInvalidOrderError('Expected "FOR" keyword after credit account identifier');
    return result;
  }

  position += 1;

  if (tokens.length <= position) {
    result.error = makeMissingKeywordError('DEBIT');
    return result;
  }

  if (!equalsIgnoreCase(tokens[position], 'DEBIT')) {
    result.error = makeInvalidOrderError('Expected "DEBIT" keyword after "FOR"');
    return result;
  }

  position += 1;

  if (tokens.length <= position) {
    result.error = makeMissingKeywordError('FROM');
    return result;
  }

  if (!equalsIgnoreCase(tokens[position], 'FROM')) {
    result.error = makeInvalidOrderError('Expected "FROM" keyword after "DEBIT"');
    return result;
  }

  position += 1;

  if (tokens.length <= position) {
    result.error = makeMissingKeywordError('ACCOUNT');
    return result;
  }

  if (!equalsIgnoreCase(tokens[position], 'ACCOUNT')) {
    result.error = makeInvalidOrderError('Expected "ACCOUNT" keyword after "FROM"');
    return result;
  }

  position += 1;

  if (tokens.length <= position) {
    result.error = makeMissingKeywordError('debit account identifier');
    return result;
  }

  result.debitAccountId = tokens[position];
  position += 1;

  if (position < tokens.length) {
    if (!equalsIgnoreCase(tokens[position], 'ON')) {
      result.error = makeInvalidOrderError('Unexpected tokens after debit account identifier');
      return result;
    }

    position += 1;

    if (position >= tokens.length) {
      result.error = makeMissingKeywordError('execution date');
      return result;
    }

    result.executeByToken = tokens[position];
    position += 1;
  }

  if (position !== tokens.length) {
    result.error = makeInvalidOrderError('Unexpected tokens at the end of instruction');
  }

  return result;
}

function parseInstruction(instruction) {
  const trimmed = instruction.trim();
  if (!trimmed) {
    const result = createEmptyParseResult();
    result.error = {
      code: 'SY03',
      reason: PaymentInstructionMessages.MALFORMED_INSTRUCTION,
    };
    return result;
  }

  const tokens = tokenizeInstruction(trimmed);

  if (!tokens.length) {
    const result = createEmptyParseResult();
    result.error = {
      code: 'SY03',
      reason: PaymentInstructionMessages.MALFORMED_INSTRUCTION,
    };
    return result;
  }

  const keyword = tokens[0].toUpperCase();

  if (keyword === 'DEBIT') {
    return parseDebitInstruction(tokens);
  }

  if (keyword === 'CREDIT') {
    return parseCreditInstruction(tokens);
  }

  const result = createEmptyParseResult();
  result.error = {
    code: 'SY03',
    reason: PaymentInstructionMessages.MALFORMED_INSTRUCTION,
  };
  return result;
}

function isPositiveIntegerString(value) {
  if (!value) return false;

  let hasDigit = false;
  for (let index = 0; index < value.length; index += 1) {
    const charCode = value.charCodeAt(index);
    if (charCode < 48 || charCode > 57) {
      return false;
    }
    hasDigit = true;
  }

  if (!hasDigit) return false;

  const numericValue = Number(value);
  if (!Number.isSafeInteger(numericValue)) return false;

  return numericValue > 0;
}

function isValidAccountId(value) {
  if (!value) return false;

  for (let index = 0; index < value.length; index += 1) {
    const charCode = value.charCodeAt(index);
    const isUpper = charCode >= 65 && charCode <= 90;
    const isLower = charCode >= 97 && charCode <= 122;
    const isDigit = charCode >= 48 && charCode <= 57;
    const isAllowedSymbol = value[index] === '-' || value[index] === '.' || value[index] === '@';

    if (!isUpper && !isLower && !isDigit && !isAllowedSymbol) {
      return false;
    }
  }

  return true;
}

function findAccountById(accounts, accountId) {
  if (!accountId) return null;

  for (let index = 0; index < accounts.length; index += 1) {
    const account = accounts[index];
    if (account.id === accountId) {
      return account;
    }
  }

  return null;
}

function buildAccountsSnapshot(
  accounts,
  debitAccountId,
  creditAccountId,
  amount,
  shouldApplyTransaction
) {
  if (!debitAccountId || !creditAccountId) {
    return [];
  }

  const snapshot = [];
  let debitFound = false;
  let creditFound = false;

  for (let index = 0; index < accounts.length; index += 1) {
    const account = accounts[index];

    if (account.id === debitAccountId || account.id === creditAccountId) {
      const balanceBefore = account.balance;
      let balanceAfter = balanceBefore;

      if (shouldApplyTransaction && typeof amount === 'number') {
        if (account.id === debitAccountId) {
          balanceAfter = balanceBefore - amount;
        } else if (account.id === creditAccountId) {
          balanceAfter = balanceBefore + amount;
        }
      }

      snapshot.push({
        id: account.id,
        balance: balanceAfter,
        balance_before: balanceBefore,
        currency:
          typeof account.currency === 'string' ? account.currency.toUpperCase() : account.currency,
      });

      if (account.id === debitAccountId) {
        debitFound = true;
      }

      if (account.id === creditAccountId) {
        creditFound = true;
      }
    }
  }

  if (!debitFound || !creditFound) {
    return [];
  }

  return snapshot;
}

function isSupportedCurrency(currency) {
  if (!currency) return false;
  const normalized = currency.toUpperCase();
  for (let index = 0; index < SUPPORTED_CURRENCIES.length; index += 1) {
    if (SUPPORTED_CURRENCIES[index] === normalized) {
      return true;
    }
  }
  return false;
}

function parseExecutionDate(executeByToken) {
  if (!executeByToken) {
    return { isValid: true, value: null };
  }

  const token = executeByToken.trim();

  if (token.length !== 10) {
    return { isValid: false };
  }

  for (let index = 0; index < token.length; index += 1) {
    const char = token[index];
    if (index === 4 || index === 7) {
      if (char !== '-') {
        return { isValid: false };
      }
    } else {
      const charCode = token.charCodeAt(index);
      if (charCode < 48 || charCode > 57) {
        return { isValid: false };
      }
    }
  }

  const year = Number(token.substring(0, 4));
  const month = Number(token.substring(5, 7));
  const day = Number(token.substring(8, 10));

  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
    return { isValid: false };
  }

  if (month < 1 || month > 12) {
    return { isValid: false };
  }

  if (day < 1 || day > 31) {
    return { isValid: false };
  }

  const constructedDate = new Date(Date.UTC(year, month - 1, day));

  if (
    constructedDate.getUTCFullYear() !== year ||
    constructedDate.getUTCMonth() + 1 !== month ||
    constructedDate.getUTCDate() !== day
  ) {
    return { isValid: false };
  }

  const comparable = year * 10000 + month * 100 + day;

  return {
    isValid: true,
    value: token,
    comparable,
  };
}

function getTodayComparableUTC() {
  const today = new Date();
  const year = today.getUTCFullYear();
  const month = today.getUTCMonth() + 1;
  const day = today.getUTCDate();
  return year * 10000 + month * 100 + day;
}

function evaluateExecutionTiming(executeByToken) {
  const parsed = parseExecutionDate(executeByToken);

  if (!parsed.isValid) {
    return { error: { code: 'DT01', reason: PaymentInstructionMessages.INVALID_DATE } };
  }

  if (!parsed.value) {
    return { executeBy: null, pending: false };
  }

  const todayComparable = getTodayComparableUTC();

  if (parsed.comparable <= todayComparable) {
    return { executeBy: parsed.value, pending: false };
  }

  return { executeBy: parsed.value, pending: true };
}

function createErrorResponse(fields, statusCode, statusReason, accounts) {
  return {
    type: fields.type,
    amount: fields.amount,
    currency: fields.currency,
    debit_account: fields.debit_account,
    credit_account: fields.credit_account,
    execute_by: fields.execute_by,
    status: 'failed',
    status_reason: statusReason,
    status_code: statusCode,
    accounts,
  };
}

async function processPaymentInstruction(serviceData) {
  let response;
  const data = validator.validate(serviceData, parsedInputSpec);

  try {
    const parseResult = parseInstruction(data.instruction || '');

    const normalizedCurrency = parseResult.currencyToken
      ? parseResult.currencyToken.toUpperCase()
      : null;
    let amountValue = null;
    if (parseResult.amountToken && isPositiveIntegerString(parseResult.amountToken)) {
      amountValue = Number(parseResult.amountToken);
    }

    const responseFields = {
      type: parseResult.type,
      amount: amountValue,
      currency: normalizedCurrency,
      debit_account: parseResult.debitAccountId,
      credit_account: parseResult.creditAccountId,
      execute_by: parseResult.executeByToken || null,
    };

    if (parseResult.error) {
      return createErrorResponse(
        responseFields,
        parseResult.error.code,
        parseResult.error.reason,
        []
      );
    }

    if (parseResult.debitAccountId && !isValidAccountId(parseResult.debitAccountId)) {
      return createErrorResponse(
        responseFields,
        'AC04',
        `${PaymentInstructionMessages.INVALID_ACCOUNT_ID_FORMAT}: invalid characters in debit account identifier`,
        []
      );
    }

    if (parseResult.creditAccountId && !isValidAccountId(parseResult.creditAccountId)) {
      return createErrorResponse(
        responseFields,
        'AC04',
        `${PaymentInstructionMessages.INVALID_ACCOUNT_ID_FORMAT}: invalid characters in credit account identifier`,
        []
      );
    }

    const debitAccount = findAccountById(data.accounts, parseResult.debitAccountId);
    const creditAccount = findAccountById(data.accounts, parseResult.creditAccountId);

    if (!debitAccount || !creditAccount) {
      return createErrorResponse(
        responseFields,
        'AC03',
        `${PaymentInstructionMessages.ACCOUNT_NOT_FOUND}: unable to locate both accounts`,
        []
      );
    }

    const accountsSnapshot = buildAccountsSnapshot(
      data.accounts,
      parseResult.debitAccountId,
      parseResult.creditAccountId,
      amountValue,
      false
    );

    if (amountValue === null) {
      responseFields.amount = null;
      return createErrorResponse(
        responseFields,
        'AM01',
        PaymentInstructionMessages.INVALID_AMOUNT,
        accountsSnapshot
      );
    }

    if (parseResult.debitAccountId === parseResult.creditAccountId) {
      return createErrorResponse(
        responseFields,
        'AC02',
        PaymentInstructionMessages.SAME_ACCOUNT,
        accountsSnapshot
      );
    }

    if (!normalizedCurrency || !isSupportedCurrency(normalizedCurrency)) {
      return createErrorResponse(
        responseFields,
        'CU02',
        PaymentInstructionMessages.UNSUPPORTED_CURRENCY,
        accountsSnapshot
      );
    }

    const debitCurrency =
      typeof debitAccount.currency === 'string' ? debitAccount.currency.toUpperCase() : null;
    const creditCurrency =
      typeof creditAccount.currency === 'string' ? creditAccount.currency.toUpperCase() : null;

    responseFields.currency = normalizedCurrency;

    if (
      !debitCurrency ||
      !creditCurrency ||
      debitCurrency !== creditCurrency ||
      debitCurrency !== normalizedCurrency ||
      creditCurrency !== normalizedCurrency
    ) {
      return createErrorResponse(
        responseFields,
        'CU01',
        PaymentInstructionMessages.ACCOUNT_CURRENCY_MISMATCH,
        accountsSnapshot
      );
    }

    if (debitAccount.balance < amountValue) {
      return createErrorResponse(
        responseFields,
        'AC01',
        `${PaymentInstructionMessages.INSUFFICIENT_FUNDS}: account ${debitAccount.id} has ${debitAccount.balance} ${debitCurrency}, needs ${amountValue} ${normalizedCurrency}`,
        accountsSnapshot
      );
    }

    const timingEvaluation = evaluateExecutionTiming(parseResult.executeByToken);

    if (timingEvaluation.error) {
      responseFields.execute_by = null;
      return createErrorResponse(
        responseFields,
        timingEvaluation.error.code,
        timingEvaluation.error.reason,
        accountsSnapshot
      );
    }

    const shouldApplyTransaction = !timingEvaluation.pending;
    const accountsResult = buildAccountsSnapshot(
      data.accounts,
      parseResult.debitAccountId,
      parseResult.creditAccountId,
      amountValue,
      shouldApplyTransaction
    );

    responseFields.execute_by = timingEvaluation.executeBy;

    response = {
      type: responseFields.type,
      amount: responseFields.amount,
      currency: responseFields.currency,
      debit_account: responseFields.debit_account,
      credit_account: responseFields.credit_account,
      execute_by: responseFields.execute_by,
      status: shouldApplyTransaction ? 'successful' : 'pending',
      status_reason: shouldApplyTransaction
        ? PaymentInstructionMessages.TRANSACTION_SUCCESS
        : PaymentInstructionMessages.TRANSACTION_PENDING,
      status_code: shouldApplyTransaction ? 'AP00' : 'AP02',
      accounts: accountsResult,
    };
  } catch (error) {
    appLogger.errorX(error, 'process-payment-instruction');
    throw error;
  }

  return response;
}

module.exports = processPaymentInstruction;
