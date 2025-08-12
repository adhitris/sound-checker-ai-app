# 🤖 AI Configuration Guide

## Quick Setup for OpenRouter AI

### 1. Get Your API Key
1. Visit [OpenRouter.ai](https://openrouter.ai/)
2. Sign up for a free account
3. Go to "Keys" section
4. Create a new API key

### 2. Configure Environment Variables
1. Copy your API key
2. Open `.env.local` file in your project root
3. Replace `your_openrouter_api_key_here` with your actual API key:

```bash
OPENROUTER_API_KEY=sk-or-v1-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

### 3. Available Models
You can change the AI model by updating the `OPENROUTER_MODEL` in `.env.local`:

**Recommended Models:**
- `anthropic/claude-3.5-sonnet` (Default - Best for sound analysis)
- `openai/gpt-4o` (Good alternative)
- `google/gemini-pro` (Budget-friendly option)
- `meta-llama/llama-3.1-8b-instruct` (Fast and efficient)

### 4. Test AI Classification
1. Restart your development server: `npm run dev`
2. Upload an audio file or record sound
3. Wait for AI analysis to complete
4. See detailed sound classification results

## 💡 Features Without API Key

Even without OpenRouter configuration, the app still provides:
- ✅ Real-time dB monitoring
- ✅ Audio file analysis
- ✅ Safety warnings
- ✅ Technical audio metrics

AI classification will show "Configuration Required" message with setup instructions.

## 🔧 Troubleshooting

**Issue: "Configuration Required" message**
- Check if `.env.local` exists
- Verify API key format
- Restart development server

**Issue: AI classification fails**
- Check internet connection
- Verify API key is valid
- Try with smaller audio files

**Issue: No AI response**
- Check OpenRouter credits/quota
- Try different model
- Review console for errors

## 📊 Cost Information

OpenRouter offers:
- **Free tier**: Limited requests per month
- **Pay-per-use**: Very affordable rates
- **No subscription**: Only pay for what you use

Most sound classifications cost less than $0.001 per request.
