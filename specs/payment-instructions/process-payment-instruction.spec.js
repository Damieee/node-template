const { expect } = require('chai');
const processPaymentInstruction = require('@app/services/payment-instructions/process-payment-instruction');

describe('processPaymentInstruction service', () => {
  it('executes a debit instruction immediately when funds are available', async () => {
    const payload = {
      accounts: [
        { id: 'a', balance: 230, currency: 'USD' },
        { id: 'b', balance: 300, currency: 'USD' },
      ],
      instruction: 'DEBIT 30 USD FROM ACCOUNT a FOR CREDIT TO ACCOUNT b',
    };

    const result = await processPaymentInstruction(payload);

    expect(result.status).to.equal('successful');
    expect(result.status_code).to.equal('AP00');
    expect(result.amount).to.equal(30);
    expect(result.currency).to.equal('USD');
    expect(result.accounts).to.have.lengthOf(2);

    const debitAccount = result.accounts.find((account) => account.id === 'a');
    const creditAccount = result.accounts.find((account) => account.id === 'b');

    expect(debitAccount.balance_before).to.equal(230);
    expect(debitAccount.balance).to.equal(200);
    expect(creditAccount.balance_before).to.equal(300);
    expect(creditAccount.balance).to.equal(330);
  });

  it('marks the instruction as pending when execute date is in the future', async () => {
    const payload = {
      accounts: [
        { id: 'deb-1', balance: 500, currency: 'GBP' },
        { id: 'cred-1', balance: 100, currency: 'GBP' },
      ],
      instruction: 'CREDIT 100 GBP TO ACCOUNT cred-1 FOR DEBIT FROM ACCOUNT deb-1 ON 2999-01-01',
    };

    const result = await processPaymentInstruction(payload);

    expect(result.status).to.equal('pending');
    expect(result.status_code).to.equal('AP02');
    expect(result.execute_by).to.equal('2999-01-01');
    expect(result.accounts).to.have.lengthOf(2);
    result.accounts.forEach((account) => {
      expect(account.balance).to.equal(account.balance_before);
    });
  });

  it('rejects instructions using unsupported currency codes', async () => {
    const payload = {
      accounts: [
        { id: 'src-1', balance: 100, currency: 'USD' },
        { id: 'dest-1', balance: 50, currency: 'USD' },
      ],
      instruction: 'DEBIT 50 EUR FROM ACCOUNT src-1 FOR CREDIT TO ACCOUNT dest-1',
    };

    const result = await processPaymentInstruction(payload);

    expect(result.status).to.equal('failed');
    expect(result.status_code).to.equal('CU02');
    expect(result.currency).to.equal('EUR');
    expect(result.accounts).to.have.lengthOf(2);
    result.accounts.forEach((account) => {
      expect(account.balance).to.equal(account.balance_before);
    });
  });
});
