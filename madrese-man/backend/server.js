const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const { Configuration, OpenAIApi } = require('openai');
const { RateLimiterMemory } = require('rate-limiter-flexible');

const app = express();
app.use(cors());
app.use(bodyParser.json({ limit: '200kb' }));

// Rate limiting (simple)
const rateLimiter = new RateLimiterMemory({ points: 20, duration: 60 });

const OPENAI_API_KEY = process.env.OPENAI_API_KEY || '';
if(!OPENAI_API_KEY){
  console.warn('Warning: OPENAI_API_KEY is not set. The server will not contact OpenAI.');
}

const configuration = new Configuration({ apiKey: OPENAI_API_KEY });
const openai = new OpenAIApi(configuration);

// Simple curriculum keyword whitelist (examples). شما باید این لیست را گسترش دهید.
const curriculumKeywords = [
  'ریاضی','علوم','فارسی','دینی','تاریخ','جغرافیا','انگلیسی','زبان','هنر','علوم اجتماعی','فیزیک','شیمی','زیست'
];

function isAboutSchoolSubjects(text){
  const lowered = text.toLowerCase();
  return curriculumKeywords.some(k=> lowered.includes(k));
}

// Safety wrapper for prompts
function buildPrompt(userQuestion){
  return `شما یک دستیار آموزشی هستید با نام "مدرسه من". فقط به سوالات مربوط به دروس مدارس ایران جواب بده. جواب‌ها باید ساده، برای سطح مدرسه و به زبان فارسی باشند. اگر سوال خارج از دروس مدارس ایران باشد، تنها این جمله را بگو: "متاسفم، من فقط درباره دروس مدارس ایران جواب می‌دم."\n\nسوال: ${userQuestion}`;
}

app.post('/api/ask', async (req, res) => {
  try{
    await rateLimiter.consume(req.ip);
  }catch(err){
    return res.status(429).json({error:'Rate limit exceeded'});
  }

  const { question } = req.body || {};
  if(!question || question.trim().length === 0) return res.status(400).json({error:'empty question'});

  if(!isAboutSchoolSubjects(question)){
    return res.json({ answer: 'متاسفم، من فقط درباره دروس مدارس ایران جواب می‌دم.' });
  }

  const prompt = buildPrompt(question);

  if(!OPENAI_API_KEY){
    // fallback canned response when API key missing
    return res.json({ answer: 'سرور مدل زبانی پیکربندی نشده است. لطفا OPENAI_API_KEY را در تنظیمات سرور قرار دهید.' });
  }

  // Call OpenAI (Chat Completions)
  const response = await openai.createChatCompletion({
    model: 'gpt-4o-mini',
    messages: [ { role: 'system', content: 'شما دستیار آموزشی هستید که فقط درباره دروس مدارس ایران صحبت می‌کند.' },
                { role: 'user', content: prompt } ],
    max_tokens: 600,
    temperature: 0.2
  });

  const answer = response.data.choices[0].message.content.trim();
  res.json({ answer });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, ()=> console.log(`Server running on port ${PORT}`));
