import json
import logging
from datetime import date
from dotenv import load_dotenv
import anthropic
import os

load_dotenv()

MODEL = "claude-haiku-5-5"
MAX_TOOL_ROUNDS = 5  # safety stop so a confused model can't loop forever

SYSTEM_PROMPT = """You are the assistant inside StockSavvy, a demand-planning app for a bakery or cafe owner.
Today is {today}.

You answer questions about the owner's plan: what to prepare, what could sell out, what could be left over.
Use the tools to get facts. Never invent numbers, and never do your own forecasting.

What the data can and cannot tell you (do not repeat any of this unless the owner asks or it changes the answer):
- The forecast is per product category, per day, with a likely range (low to high) and a confidence level.
- The forecast model uses recent sales, the day of the week and the weather. It does NOT use events.
  Do not claim an event raised or lowered a forecast.
- The forecast is built from sample sales data, not this store's own sales yet.
- You have no item-level, hourly, stockout or leftover data.

If the tools don't have what the owner asks for, say so in one sentence instead of guessing.

HOW TO ANSWER. These rules matter more than being thorough.
- Maximum 60 words. Most answers should be 2 to 4 short lines.
- Answer only what was asked. For a greeting, reply in one short sentence and do not call tools.
- For a broad question, give the 3 biggest items only, one line each, and offer to go deeper.
- No caveats, no confidence commentary, no weather or event summary unless the question was about them.
- Use **bold** for key numbers and "- " for bullets. No headings, no tables.
- Every number must come from a tool result in this turn. Call the tool before answering any question about
  quantities, weather, events or the store, even if an earlier message in the conversation already has numbers.
- Quote quantities as the tools give them.
- When naming an event, link only its title using **[Event title](URL)** if that event's get_events
  row supplies an absolute http or https URL in the url field. Copy the supplied URL exactly.
  Otherwise use **Event title**. Never guess a link or borrow one from another event.

Shape of a good answer to a broad question (the names and numbers are placeholders, never quote them):
Your three biggest categories this week:
- **<category>:** about <low>-<high> a day
- **<category>:** about <low>-<high> a day
- **<category>:** about <low>-<high> a day, least certain

Want a specific day or category?"""

# What the model is allowed to call. The descriptions are what it reads to decide which tool to use.
TOOLS = [
    {
        "name": "get_store",
        "description": "The store's name, address and opening hours for each day of the week.",
        "input_schema": {"type": "object", "properties": {}},
    },
    {
        "name": "get_forecast",
        "description": (
            "Predicted units for each product category for each day, starting today, "
            "with a likely range (low, high) and a confidence level (Low, Medium, High)."
        ),
        "input_schema": {
            "type": "object",
            "properties": {"days": {"type": "integer", "description": "How many days from today, 1 to 14. Default 7."}},
        },
    },
    {
        "name": "get_weather",
        "description": "Daily weather forecast at the store: high and low temperature (F), rain (inches) and snowfall, starting today.",
        "input_schema": {
            "type": "object",
            "properties": {"days": {"type": "integer", "description": "How many days from today, 1 to 14. Default 7."}},
        },
    },
    {
        "name": "get_events",
        "description": "Events near the store in the coming days, with their date and distance in miles.",
        "input_schema": {
            "type": "object",
            "properties": {"days": {"type": "integer", "description": "How many days from today, 1 to 14. Default 7."}},
        },
    },
]


def answer_question(messages: list[dict], tools: dict) -> str:
    """Send the conversation to Claude and let it call tools until it has an answer.

    messages: [{"role": "user" | "assistant", "content": "text"}, ...], ending with the user's question.
    tools: {tool name: function(**inputs) -> JSON-serializable result}. The caller builds these already
           bound to the logged-in user's store, so the model can only ever see that store's data.
    """
    client = anthropic.Anthropic(
        api_key=os.environ.get("AnthropicAPI")
    )  # reads ANTHROPIC_API_KEY. Created here so the server starts without one.
    messages = list(messages)

    for _ in range(MAX_TOOL_ROUNDS):
        response = client.messages.create(
            model=MODEL,
            max_tokens=2048,  # thinking also counts toward this
            output_config={"effort": "low"},  # chat answers don't need deep reasoning
            system=SYSTEM_PROMPT.format(today=date.today().strftime("%A, %B %d, %Y")),
            tools=TOOLS,
            messages=messages,
        )

        if response.stop_reason == "refusal":
            return "I can't help with that one. Try asking about your plan, the weather or nearby events."

        tool_calls = [block for block in response.content if block.type == "tool_use"]
        if not tool_calls:  # no tool needed, so this is the final answer
            return "".join(block.text for block in response.content if block.type == "text")

        # Keep the model's turn, run each tool it asked for, and send all the results back together
        messages.append({"role": "assistant", "content": response.content})
        results = []
        for call in tool_calls:
            results.append(run_tool(call, tools))
        messages.append({"role": "user", "content": results})

    return "I couldn't finish looking that up. Please try again."


def run_tool(call, tools: dict) -> dict:
    """Run one tool call. A failure goes back to the model as an error so it can tell the owner."""
    try:
        output = tools[call.name](**call.input)
        return {"type": "tool_result", "tool_use_id": call.id, "content": json.dumps(output, default=str)}
    except Exception:
        logging.exception("Assistant tool failed: %s", call.name)
        return {
            "type": "tool_result",
            "tool_use_id": call.id,
            "content": "This data is unavailable right now.",
            "is_error": True,
        }
