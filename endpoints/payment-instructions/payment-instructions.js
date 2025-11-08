const { createHandler } = require('@app-core/server');
const { appLogger } = require('@app-core/logger');
const processPaymentInstruction = require('@app/services/payment-instructions/process-payment-instruction');

module.exports = createHandler({
  path: '/payment-instructions',
  method: 'post',
  middlewares: [],
  async onResponseEnd(requestComponents, responseComponents) {
    appLogger.info(
      {
        requestContext: requestComponents,
        response: responseComponents,
      },
      'payment-instructions-request-completed'
    );
  },
  async handler(requestComponents, helpers) {
    const payload = requestComponents.body;
    const result = await processPaymentInstruction(payload);

    const isFailure = result.status === 'failed';

    return {
      status: isFailure
        ? helpers.http_statuses.HTTP_400_BAD_REQUEST
        : helpers.http_statuses.HTTP_200_OK,
      data: result,
    };
  },
});
