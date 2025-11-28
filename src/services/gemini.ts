export interface AISuggestion {
  icon: string;
  title: string;
  description: string;
}

interface WeatherData {
  temperature: number;
  condition: string;
  windSpeed: number;
  humidity: number;
  location: string;
  maxTemp?: number;
  minTemp?: number;
  tomorrowCondition?: string;
  tomorrowMaxTemp?: number;
  tempUnit: string;
}

const GEMINI_API_KEY = 'AIzaSyA_U0piSwHiRil9USi7pzf58Y291xyLx6c';
const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent';

export class GeminiService {
  static async generateWeatherSuggestions(weatherData: WeatherData): Promise<AISuggestion[]> {
    try {
      const prompt = this.buildPrompt(weatherData);
      
      const response = await fetch(
        `${GEMINI_API_URL}?key=${GEMINI_API_KEY}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            contents: [{
              parts: [{
                text: prompt
              }]
            }]
          })
        }
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error('Gemini API error:', errorData);
        throw new Error(`Gemini API failed: ${response.status}`);
      }

      const data = await response.json();
      
      if (!data.candidates || !data.candidates[0] || !data.candidates[0].content) {
        throw new Error('Invalid response from Gemini API');
      }

      const text = data.candidates[0].content.parts[0].text;
      return this.parseSuggestions(text, weatherData);
    } catch (error) {
      console.error('Error calling Gemini API:', error);
      // Return empty array to fallback to rule-based suggestions
      return [];
    }
  }

  private static buildPrompt(weather: WeatherData): string {
    return `You are a helpful weather assistant. Based on the following weather data, provide 3-4 practical, actionable suggestions for the user. Each suggestion must include:
1. An appropriate emoji icon
2. A short, clear title (max 60 characters)
3. A detailed description with specific temperature values and weather conditions (max 200 characters)

Weather Data:
- Current Temperature: ${weather.temperature}${weather.tempUnit}
- Weather Condition: ${weather.condition}
- Wind Speed: ${Math.round(weather.windSpeed)} km/h
- Humidity: ${Math.round(weather.humidity)}%
- Location: ${weather.location}
${weather.maxTemp ? `- Today's High: ${weather.maxTemp}${weather.tempUnit}` : ''}
${weather.minTemp ? `- Today's Low: ${weather.minTemp}${weather.tempUnit}` : ''}
${weather.tomorrowCondition ? `- Tomorrow: ${weather.tomorrowCondition}, High: ${weather.tomorrowMaxTemp}${weather.tempUnit}` : ''}

IMPORTANT: You must respond with ONLY a valid JSON array, no other text. Format:
[
  {
    "icon": "👕",
    "title": "Light jacket recommended",
    "description": "Current temp ${weather.temperature}${weather.tempUnit}, feels cool - A light jacket or sweater will keep you comfortable"
  },
  {
    "icon": "☔",
    "title": "Umbrella essential",
    "description": "${weather.condition} expected - Bring an umbrella and waterproof jacket"
  }
]

Focus on:
- Clothing recommendations based on temperature (include specific temp values)
- Weather-specific items (umbrella, sunscreen, etc.)
- Safety considerations (wind, storms, etc.)
- Tomorrow's forecast if significantly different

Return ONLY the JSON array, nothing else.`;
  }

  private static parseSuggestions(text: string, weatherData: WeatherData): AISuggestion[] {
    try {
      // Try to extract JSON from the response (might have markdown code blocks)
      let jsonText = text.trim();
      
      // Remove markdown code blocks if present
      jsonText = jsonText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      
      // Try to find JSON array in the text
      const jsonMatch = jsonText.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        jsonText = jsonMatch[0];
      }

      const suggestions = JSON.parse(jsonText);
      
      // Validate and format suggestions
      if (Array.isArray(suggestions)) {
        return suggestions
          .filter(s => s.icon && s.title && s.description)
          .slice(0, 4)
          .map(s => ({
            icon: s.icon,
            title: s.title.substring(0, 60),
            description: s.description.substring(0, 200)
          }));
      }
      
      return [];
    } catch (error) {
      console.error('Error parsing Gemini suggestions:', error);
      return [];
    }
  }
}

