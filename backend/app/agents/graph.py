from langgraph.graph import END, StateGraph

from app.agents.draft import draft_node
from app.agents.enrich import enrich_node
from app.agents.persona import persona_node
from app.agents.planner import planner_node
from app.agents.sequencer import sequencer_node
from app.agents.state import AgentState

MAX_LOOPS = 8
ROUTES = {
    "enrich": "enrich",
    "persona": "persona",
    "draft": "draft",
    "sequence": "sequencer",
    "done": END,
}


def _route(state: AgentState) -> str:
    if state.get("loop_count", 0) >= MAX_LOOPS:
        return "done"
    action = state.get("next_action", "done")
    return action if action in ROUTES else "done"


def build_graph():
    graph = StateGraph(AgentState)
    graph.add_node("planner", planner_node)
    graph.add_node("enrich", enrich_node)
    graph.add_node("persona", persona_node)
    graph.add_node("draft", draft_node)
    graph.add_node("sequencer", sequencer_node)

    graph.set_entry_point("planner")
    graph.add_conditional_edges("planner", _route, ROUTES)

    for node in ("enrich", "persona", "draft", "sequencer"):
        graph.add_edge(node, "planner")

    return graph.compile()
