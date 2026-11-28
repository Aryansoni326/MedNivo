const fs = require('fs');
const readline = require('readline');

async function findInTranscript() {
  const filePath = 'C:/Users/LENOVO/.gemini/antigravity/brain/5f24e96b-b138-40b3-af0e-4185911c7a5d/.system_generated/logs/transcript.jsonl';
  const fileStream = fs.createReadStream(filePath);
  const rl = readline.createInterface({ input: fileStream, crlfDelay: Infinity });

  for await (const line of rl) {
    if (line.includes('screenshot_reserve1_create_review')) {
      console.log('Found match:', line.substring(0, 300));
    }
  }
}

findInTranscript().catch(console.error);
