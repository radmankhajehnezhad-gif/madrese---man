import React, { useState, useRef } from 'react';

function App(){
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const recognizingRef = useRef(false);

  // Speech recognition (browser)
  const startListening = async ()=>{
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if(!SpeechRecognition) return alert('مرورگر شما از ضبط صدا پشتیبانی نمی‌کند.');
    const recognition = new SpeechRecognition();
    recognition.lang = 'fa-IR';
    recognition.interimResults = false;
    recognition.onresult = e => {
      const text = Array.from(e.results).map(r=>r[0].transcript).join('');
      setInput(text);
    };
    recognition.start();
  };

  const speak = (text)=>{
    if(!window.speechSynthesis) return;
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'fa-IR';
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utter);
  }

  const send = async ()=>{
    if(!input.trim()) return;
    const userMsg = { who: 'user', text: input };
    setMessages(m=>[...m, userMsg]);
    setInput('');

    try{
      const res = await fetch(process.env.REACT_APP_API_URL + '/api/ask', {
        method: 'POST', headers: { 'Content-Type':'application/json' },
        body: JSON.stringify({ question: userMsg.text })
      });
      const data = await res.json();
      const answer = data.answer || 'پاسخی دریافت نشد.';
      const botMsg = { who:'bot', text: answer };
      setMessages(m=>[...m, botMsg]);
      // speak
      speak(answer);
    }catch(err){
      const botMsg = { who:'bot', text: 'خطا در ارتباط با سرور' };
      setMessages(m=>[...m, botMsg]);
    }
  }

  return (
    <div style={{maxWidth:720, margin:'30px auto', fontFamily:'Tahoma, Arial'}}>
      <h1>مدرسه من — چت آموزشی</h1>
      <div style={{border:'1px solid #ddd', padding:12, minHeight:300}}>
        {messages.map((m,i)=>(
          <div key={i} style={{textAlign: m.who==='user' ? 'right' : 'left', margin:'8px 0'}}>
            <div style={{display:'inline-block', padding:8, borderRadius:8, background: m.who==='user' ? '#e6f7ff' : '#f3f3f3'}}>{m.text}</div>
          </div>
        ))}
      </div>

      <div style={{display:'flex', marginTop:10}}>
        <button onClick={startListening}>🎤 ضبط</button>
        <input style={{flex:1, marginLeft:8, padding:8}} value={input} onChange={e=>setInput(e.target.value)} placeholder='سوالت رو تایپ کن یا ضبط کن' />
        <button onClick={send}>ارسال</button>
      </div>

      <p style={{color:'#666', marginTop:12}}>توجه: پاسخ‌ها فقط درباره دروس مدارس ایران خواهند بود.</p>
    </div>
  );
}

export default App;
