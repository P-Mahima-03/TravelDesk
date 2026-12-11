export const fields = [
  {
    "key": "days",
    "label": "Sightseeing days",
    "initial": 3,
    "min": 1,
    "max": 365,
    "integer": true
  },
  {
    "key": "hours",
    "label": "Available hours per day",
    "initial": 8,
    "min": 0.25,
    "max": 24,
    "integer": false
  },
  {
    "key": "activities",
    "label": "Number of activities",
    "initial": 8,
    "min": 0,
    "max": 10000,
    "integer": true
  },
  {
    "key": "duration",
    "label": "Average activity duration (minutes)",
    "initial": 75,
    "min": 0,
    "max": 1440,
    "integer": true
  },
  {
    "key": "travel",
    "label": "Average transfer per activity (minutes)",
    "initial": 20,
    "min": 0,
    "max": 1440,
    "integer": true
  },
  {
    "key": "breaks",
    "label": "Daily meal and rest breaks (minutes)",
    "initial": 90,
    "min": 0,
    "max": 1440,
    "integer": true
  },
  {
    "key": "reserve",
    "label": "Daily buffer (minutes)",
    "initial": 30,
    "min": 0,
    "max": 1440,
    "integer": true
  }
];
