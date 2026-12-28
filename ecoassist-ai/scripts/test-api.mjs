const BASE_URL = process.env.API_BASE_URL || "http://localhost:3000";

const TEST_CASES = [
  {
    name: "Water",
    payload: {
      message: "How can I fix a leaky faucet and save water?",
      selectedCategory: "Water",
    },
  },
  {
    name: "Electricity",
    payload: {
      message: "Best ways to reduce electricity usage with LED bulbs and solar?",
      selectedCategory: "Electricity",
    },
  },
  {
    name: "Waste",
    payload: {
      message: "How do I reduce plastic waste and start composting?",
      selectedCategory: "Waste",
    },
  },
  {
    name: "Recycling",
    payload: {
      message: "Tips for sorting paper, glass, and e-waste for recycling?",
      selectedCategory: "Recycling",
    },
  },
  {
    name: "Climate",
    payload: {
      message: "How can I lower my carbon emissions on my daily commute?",
      selectedCategory: "Climate",
    },
  },
  {
    name: "Unknown Fallback",
    payload: {
      message: "Tell me something interesting about outer space",
    },
  },
];

async function runTests() {
  let passed = 0;
  let failed = 0;

  for (const testCase of TEST_CASES) {
    try {
      const response = await fetch(`${BASE_URL}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(testCase.payload),
      });

      const data = await response.json();

      const isValid =
        response.status === 200 &&
        typeof data.reply === "string" &&
        Array.isArray(data.mappedSDGs) &&
        Array.isArray(data.recommendations);

      if (isValid) {
        passed += 1;
        console.log(
          `[PASS] ${testCase.name}: HTTP ${response.status} | SDGs=${data.mappedSDGs.length} | Tips=${data.recommendations.length}`
        );
      } else {
        failed += 1;
        console.error(`[FAIL] ${testCase.name}: Invalid response`, {
          status: response.status,
          data,
        });
      }
    } catch (error) {
      failed += 1;
      console.error(`[FAIL] ${testCase.name}: Request error`, error);
    }
  }

  console.log(`\nSummary: ${passed} passed, ${failed} failed.`);
  if (failed > 0) {
    process.exit(1);
  }
}

runTests();
