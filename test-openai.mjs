import OpenAI from "openai";
import "dotenv/config";

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const response = await client.responses.create({
  model: "gpt-6.1-sol",
  input: "Hello! Test Tic Assist API.",
});

console.log(response.output_text);
