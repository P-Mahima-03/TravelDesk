export const fields = [
  {
    "key": "premiumA",
    "label": "Plan A total premium",
    "initial": 1400,
    "min": 0,
    "max": 10000000,
    "integer": false
  },
  {
    "key": "excessA",
    "label": "Plan A excess per eligible claim",
    "initial": 2000,
    "min": 0,
    "max": 10000000,
    "integer": false
  },
  {
    "key": "premiumB",
    "label": "Plan B total premium",
    "initial": 2200,
    "min": 0,
    "max": 10000000,
    "integer": false
  },
  {
    "key": "excessB",
    "label": "Plan B excess per eligible claim",
    "initial": 500,
    "min": 0,
    "max": 10000000,
    "integer": false
  },
  {
    "key": "claims",
    "label": "Hypothetical eligible claims",
    "initial": 1,
    "min": 0,
    "max": 20,
    "integer": true
  },
  {
    "key": "amount",
    "label": "Eligible amount per claim",
    "initial": 5000,
    "min": 0,
    "max": 10000000,
    "integer": false
  }
];
