"""Chat Agent - Handles conversational interactions using Agno Agent."""
from agno.agent import Agent
from agno.models.openai import OpenAIChat
from typing import List, Optional
from models import ChatMessage, ChatRequest, FusedData, ReasoningResult, Evidence, Location
from config import settings


class ChatAgent:
    """Agent responsible for conversational interactions using Agno Agent."""
    
    def __init__(self):
        # Create Agno agent for chat (legacy - now using main pollution_agent)
        self.agent = Agent(
            name="ChatAgent",
            model=OpenAIChat(
                id="gpt-4o-mini",
                api_key=settings.openai_api_key
            ),
            instructions="""You are a helpful environmental assistant for PollutionAgent. 
Answer user questions about air quality in a conversational, friendly, and informative manner.
Always provide evidence-backed answers when pollution data is available.""",
            markdown=True,
        )
    
    async def respond(
        self,
        request: ChatRequest,
        fused_data: Optional[FusedData] = None,
        reasoning: Optional[ReasoningResult] = None,
        evidence: Optional[Evidence] = None
    ) -> ChatMessage:
        """
        Generate conversational response to user query.
        
        Args:
            request: Chat request with message and context
            fused_data: Current pollution data (optional)
            reasoning: Current reasoning result (optional)
            evidence: Current evidence (optional)
            
        Returns:
            ChatMessage with assistant response
        """
        # Build context-aware prompt
        prompt = self._build_chat_prompt(request, fused_data, reasoning, evidence)
        
        try:
            # Generate response using Gemini
            response = self._generate_response(prompt, request.conversation_history)
            
            return ChatMessage(
                role="assistant",
                content=response
            )
            
        except Exception as e:
            # Fallback response
            return ChatMessage(
                role="assistant",
                content=f"I apologize, but I encountered an error processing your question. Please try again. Error: {str(e)}"
            )
    
    def _build_chat_prompt(
        self,
        request: ChatRequest,
        fused_data: Optional[FusedData],
        reasoning: Optional[ReasoningResult],
        evidence: Optional[Evidence]
    ) -> str:
        """Build context-aware prompt for chat agent."""
        prompt = """You are a helpful environmental assistant for PollutionAgent, an AI system that explains air pollution.

Your role is to answer user questions about air quality in a conversational, friendly, and informative manner.
Always provide evidence-backed answers when pollution data is available.

"""
        
        # Add current context if available
        if fused_data and reasoning and evidence:
            prompt += f"""
Current Context:
Location: {fused_data.location.latitude}, {fused_data.location.longitude}
{f"Address: {fused_data.location.address}" if fused_data.location.address else ""}

Current Air Quality:
- AQI: {fused_data.pollution.aqi} ({fused_data.pollution.aqi_level.value if fused_data.pollution.aqi_level else 'Unknown'})
- PM2.5: {fused_data.pollution.pm25} µg/m³
- PM10: {fused_data.pollution.pm10} µg/m³
- NO₂: {fused_data.pollution.no2} µg/m³

Weather:
- Wind: {fused_data.weather.wind_speed} m/s from {self._wind_direction_name(fused_data.weather.wind_direction)}
- Temperature: {fused_data.weather.temperature}°C

Analysis:
- Primary Cause: {reasoning.primary_cause}
- Explanation: {reasoning.explanation}
- Confidence: {reasoning.confidence_score}%
{f"- Health Advisory: {reasoning.health_advisory}" if reasoning.health_advisory else ""}

"""
        
        # Add conversation history
        if request.conversation_history:
            prompt += "\nConversation History:\n"
            for msg in request.conversation_history[-5:]:  # Last 5 messages
                prompt += f"{msg.role}: {msg.content}\n"
        
        prompt += f"\nUser Question: {request.message}\n\n"
        prompt += """Please provide a helpful, conversational response. Be concise but informative. 
If the question is about current air quality and you have the context above, use it. 
If not, provide general information about air quality and pollution.

Response:"""
        
        return prompt
    
    def _generate_response(
        self,
        prompt: str,
        conversation_history: List[ChatMessage]
    ) -> str:
        """Generate response using Agno Agent."""
        try:
            # Use Agno agent to generate response
            response = self.agent.run(
                input=prompt,
                stream=False
            )
            
            if not response or not response.content:
                raise Exception("Empty response from Agno agent")
            
            return response.content
        except Exception as e:
            raise Exception(f"Failed to generate chat response: {str(e)}")
    
    @staticmethod
    def _wind_direction_name(degrees: int) -> str:
        """Convert wind direction degrees to cardinal direction."""
        directions = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE",
                     "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"]
        index = round(degrees / 22.5) % 16
        return directions[index]

