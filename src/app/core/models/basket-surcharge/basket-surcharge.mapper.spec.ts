import { BasketSurchargeMapper } from './basket-surcharge.mapper';

describe('Basket Surcharge Mapper', () => {
  describe('fromData', () => {
    it(`should return BasketSurcharge when getting BasketSurchargeData`, () => {
      const basketSurcharge = BasketSurchargeMapper.fromData({
        name: 'Battery Deposit Surcharge',
        description: 'Surcharge for battery deposit',
        amount: {
          gross: { value: 654.56, currency: 'USD' },
          net: { value: 647.56, currency: 'USD' },
        },
      });

      expect(basketSurcharge).toMatchInlineSnapshot(`
        {
          "amount": {
            "currency": "USD",
            "gross": 654.56,
            "net": 647.56,
            "type": "PriceItem",
          },
          "description": "Surcharge for battery deposit",
          "displayName": "Battery Deposit Surcharge",
        }
      `);
    });
  });
});
