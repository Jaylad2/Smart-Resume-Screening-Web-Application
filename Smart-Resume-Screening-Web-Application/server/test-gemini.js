// Test Gemini API connection and list available models
require('dotenv').config();
const { GoogleGenerativeAI } = require('@google/generative-ai');

async function listModels() {
  console.log('Listing available Gemini models...\n');
  try {
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    
    // Try to list models (if supported by SDK)
    if (genAI.listModels) {
      const models = await genAI.listModels();
      console.log('Available models:', models);
    } else {
      console.log('listModels not available in this SDK version');
    }
  } catch (error) {
    console.log('Could not list models:', error.message);
  }
}

async function testModel(modelName) {
  console.log(`\nTesting model: ${modelName}`);
  try {
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: modelName });
    
    const result = await model.generateContent('Say "Hello" in JSON: {"status": "working"}');
    const text = result.response.text();
    
    console.log(`✅ ${modelName} is working!`);
    console.log('Response:', text.substring(0, 100));
    return true;
  } catch (error) {
    console.log(`❌ ${modelName} failed: ${error.message}`);
    return false;
  }
}

async function testGemini() {
  console.log('Testing Gemini API...');
  console.log('API Key:', process.env.GEMINI_API_KEY ? 'Present (length: ' + process.env.GEMINI_API_KEY.length + ')' : 'Missing');
  console.log('');
  
  await listModels();
  
  // Test common model names - prioritize 2.5-flash
  const modelsToTest = [
    'gemini-2.5-flash',
    'gemini-2.0-flash-exp',
    'gemini-1.5-flash-latest',
    'gemini-1.5-pro-latest',
    'gemini-pro',
    'gemini-1.0-pro',
    'gemini-1.5-pro',
    'gemini-1.5-flash',
    'models/gemini-2.5-flash',
    'models/gemini-1.5-flash'
  ];
  
  console.log('\n--- Testing Different Model Names ---');
  for (const modelName of modelsToTest) {
    const success = await testModel(modelName);
    if (success) {
      console.log(`\n🎉 SUCCESS! Use this model name: ${modelName}`);
      break;
    }
  }
}

testGemini();
