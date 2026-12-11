export const fields = [
  {
    "key": "layover",
    "label": "Scheduled connection (minutes)",
    "initial": 150,
    "min": 0,
    "max": 10080,
    "integer": true
  },
  {
    "key": "arrivalDelay",
    "label": "Expected arrival delay (minutes)",
    "initial": 20,
    "min": 0,
    "max": 10080,
    "integer": true
  },
  {
    "key": "transfer",
    "label": "Terminal transfer (minutes)",
    "initial": 35,
    "min": 0,
    "max": 10080,
    "integer": true
  },
  {
    "key": "checks",
    "label": "Security and immigration (minutes)",
    "initial": 40,
    "min": 0,
    "max": 10080,
    "integer": true
  },
  {
    "key": "boarding",
    "label": "Boarding cutoff (minutes before departure)",
    "initial": 25,
    "min": 0,
    "max": 10080,
    "integer": true
  },
  {
    "key": "buffer",
    "label": "Personal safety buffer (minutes)",
    "initial": 20,
    "min": 0,
    "max": 10080,
    "integer": true
  }
];
