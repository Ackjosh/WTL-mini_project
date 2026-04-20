const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:4000";

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      "Content-Type": "application/json"
    },
    ...options
  });

  const payload = await response.json();
  if (!response.ok || !payload.success) {
    throw new Error(payload.error || "Request failed");
  }
  return payload;
}

export function generateCase(difficulty) {
  return request("/generate-case", {
    method: "POST",
    body: JSON.stringify({ difficulty })
  });
}

export function chatWithSuspect(suspectId, caseId, message) {
  return request(`/chat/${suspectId}`, {
    method: "POST",
    body: JSON.stringify({ caseId, message })
  });
}

export function accuse(caseId, suspectId, reason, questionsAsked, timeTakenSeconds) {
  return request("/accuse", {
    method: "POST",
    body: JSON.stringify({
      caseId,
      suspectId,
      reason,
      questionsAsked,
      timeTakenSeconds
    })
  });
}
