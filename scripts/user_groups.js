import http from "k6/http";
import { sleep, check, group } from "k6";
import { htmlReport } from "https://raw.githubusercontent.com/benc-uk/k6-reporter/main/dist/bundle.js";

const BASE_URL = __ENV.BASE_URL || "https://test.k6.io";

export const options = {
  stages: [
    { duration: "5s", target: 10 }, // Ramp-up to 10 VUs over 5 seconds
    { duration: "3s", target: 10 }, // Stay at 10 VUs for 3 seconds
    { duration: "5s", target: 0 }, // Ramp-down to 0 VUs over 5 seconds
  ],

  thresholds: {
    http_req_duration: ["p(95)<500"], // 95% of requests must complete below 500ms
  },
};

export default function () {
  group("Open Home Page", () => {
    const response = http.get(BASE_URL);

    check(response, {
      "status is 200": (r) => r.status === 200,
    });
  });

  sleep(1);

  group("Open News Page", () => {
    const response = http.get(`${BASE_URL}/news.php`);

    check(response, {
      "news loaded": (r) => r.status === 200,
    });
  });

  sleep(1);

  group("Open Blogs Page", () => {
    const response = http.get(`${BASE_URL}/blog`);

    check(response, {
      "blog loaded": (r) => r.status === 200,
    });
  });

  sleep(2);
}

export function handleSummary(data) {
  return {
    "reports/HTMLReport1.html": htmlReport(data),
  };
}
