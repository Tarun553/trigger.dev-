"use client";

import { useState, useEffect } from "react";

export default function HomePage() {
  const [topic, setTopic] = useState("");
  const [loading, setLoading] = useState(false);
  const [research, setResearch] = useState<any[]>([]);
  const [scheduled, setScheduled] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<"research" | "scheduled">(
    "research",
  );

  useEffect(() => {
    fetchResearch();
    fetchScheduled();

    const interval = setInterval(() => {
      fetchResearch();
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  const fetchResearch = async () => {
    try {
      const res = await fetch("/api/research");
      const data = await res.json();
      if (data.success) {
        setResearch(data.data);
      }
    } catch (error) {
      console.error("Error fetching research:", error);
    }
  };

  const fetchScheduled = async () => {
    try {
      const res = await fetch("/api/scheduled");
      const data = await res.json();
      if (data.success) {
        setScheduled(data.data);
      }
    } catch (error) {
      console.error("Error fetching scheduled:", error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!topic.trim()) return;

    setLoading(true);

    try {
      const res = await fetch("/api/research", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic }),
      });

      const data = await res.json();

      if (data.success) {
        setTopic("");
        fetchResearch();
        alert("Research started! Check the list below for progress.");
      } else {
        alert("Error: " + data.error);
      }
    } catch (error) {
      console.error("Error starting research:", error);
      alert("Failed to start research");
    } finally {
      setLoading(false);
    }
  };

  const addScheduled = async (schedule: "daily" | "weekly") => {
    if (!topic.trim()) {
      alert("Please enter a topic first");
      return;
    }

    try {
      const res = await fetch("/api/scheduled", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic, schedule }),
      });

      const data = await res.json();

      if (data.success) {
        setTopic("");
        fetchScheduled();
        alert(`Scheduled ${schedule} research for: ${topic}`);
      } else {
        alert("Error: " + data.error);
      }
    } catch (error) {
      console.error("Error scheduling research:", error);
      alert("Failed to schedule research");
    }
  };

  const deleteScheduled = async (id: string) => {
    if (!confirm("Delete this scheduled research?")) return;

    try {
      await fetch(`/api/scheduled?id=${id}`, { method: "DELETE" });
      fetchScheduled();
    } catch (error) {
      console.error("Error deleting scheduled research:", error);
      alert("Failed to delete");
    }
  };

  const toggleScheduled = async (id: string, isActive: boolean) => {
    try {
      await fetch("/api/scheduled", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, isActive: !isActive }),
      });
      fetchScheduled();
    } catch (error) {
      console.error("Error updating scheduled research:", error);
      alert("Failed to update");
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            🤖 AI Research Assistant
          </h1>
          <p className="text-gray-600">
            Powered by Trigger.dev • Claude AI • Next.js
          </p>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Research Topic
              </label>
              <input
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g., Quantum computing trends in 2025"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                maxLength={200}
              />
            </div>

            <div className="flex gap-3">
              <button
                type="submit"
                disabled={loading || !topic.trim()}
                className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed font-medium"
              >
                {loading ? "Starting..." : "🔍 Start Research Now"}
              </button>

              <button
                type="button"
                onClick={() => addScheduled("daily")}
                disabled={!topic.trim()}
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-gray-300"
              >
                📅 Daily
              </button>

              <button
                type="button"
                onClick={() => addScheduled("weekly")}
                disabled={!topic.trim()}
                className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:bg-gray-300"
              >
                📅 Weekly
              </button>
            </div>
          </form>

          <div className="mt-4 p-3 bg-blue-50 rounded-lg text-sm text-blue-800">
            💡 <strong>Tip:</strong> Click "Start Research Now" for immediate
            results, or schedule daily/weekly automatic research on any topic!
          </div>
        </div>

        <div className="flex gap-4 mb-6">
          <button
            onClick={() => setActiveTab("research")}
            className={`px-6 py-2 rounded-lg font-medium ${
              activeTab === "research"
                ? "bg-blue-600 text-white"
                : "bg-white text-gray-700 hover:bg-gray-100"
            }`}
          >
            Research Jobs ({research.length})
          </button>
          <button
            onClick={() => setActiveTab("scheduled")}
            className={`px-6 py-2 rounded-lg font-medium ${
              activeTab === "scheduled"
                ? "bg-blue-600 text-white"
                : "bg-white text-gray-700 hover:bg-gray-100"
            }`}
          >
            Scheduled ({scheduled.length})
          </button>
        </div>

        {activeTab === "research" && (
          <div className="space-y-4">
            {research.length === 0 ? (
              <div className="bg-white rounded-lg shadow-md p-8 text-center text-gray-500">
                No research jobs yet. Start one above!
              </div>
            ) : (
              research.map((item) => (
                <ResearchCard key={item.id} research={item} />
              ))
            )}
          </div>
        )}

        {activeTab === "scheduled" && (
          <div className="space-y-4">
            {scheduled.length === 0 ? (
              <div className="bg-white rounded-lg shadow-md p-8 text-center text-gray-500">
                No scheduled research yet. Add one above!
              </div>
            ) : (
              scheduled.map((item) => (
                <div
                  key={item.id}
                  className="bg-white rounded-lg shadow-md p-6"
                >
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-lg font-semibold text-gray-900">
                          {item.topic}
                        </h3>
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-medium ${
                            item.schedule === "daily"
                              ? "bg-green-100 text-green-800"
                              : "bg-purple-100 text-purple-800"
                          }`}
                        >
                          {item.schedule}
                        </span>
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-medium ${
                            item.isActive
                              ? "bg-blue-100 text-blue-800"
                              : "bg-gray-100 text-gray-800"
                          }`}
                        >
                          {item.isActive ? "Active" : "Paused"}
                        </span>
                      </div>

                      <div className="text-sm text-gray-600 space-y-1">
                        <p>Runs: {item.runCount || 0} times</p>
                        {item.lastRun && (
                          <p>
                            Last run: {new Date(item.lastRun).toLocaleString()}
                          </p>
                        )}
                        {item.nextRun && (
                          <p>
                            Next run: {new Date(item.nextRun).toLocaleString()}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <button
                        onClick={() => toggleScheduled(item.id, item.isActive)}
                        className="px-4 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300"
                      >
                        {item.isActive ? "Pause" : "Resume"}
                      </button>
                      <button
                        onClick={() => deleteScheduled(item.id)}
                        className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function ResearchCard({ research }: { research: any }) {
  const statusColors = {
    pending: "bg-yellow-100 text-yellow-800",
    running: "bg-blue-100 text-blue-800",
    completed: "bg-green-100 text-green-800",
    failed: "bg-red-100 text-red-800",
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex justify-between items-start mb-4">
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-2">
            <h3 className="text-xl font-semibold text-gray-900">
              {research.topic}
            </h3>
            <span
              className={`px-3 py-1 rounded-full text-xs font-medium ${
                statusColors[research.status as keyof typeof statusColors]
              }`}
            >
              {research.status}
            </span>
          </div>

          <div className="text-sm text-gray-600">
            Started: {new Date(research.createdAt).toLocaleString()}
            {research.completedAt && (
              <>
                {" "}
                • Completed: {new Date(research.completedAt).toLocaleString()}
              </>
            )}
          </div>
        </div>
      </div>

      {research.status === "completed" && (
        <div className="space-y-4 border-t pt-4">
          {research.summary && (
            <div>
              <h4 className="font-medium text-gray-900 mb-2">Summary</h4>
              <p className="text-gray-700">{research.summary}</p>
            </div>
          )}

          {research.keyFindings && research.keyFindings.length > 0 && (
            <div>
              <h4 className="font-medium text-gray-900 mb-2">Key Findings</h4>
              <ul className="list-disc list-inside space-y-1 text-gray-700">
                {research.keyFindings.map((finding: string, i: number) => (
                  <li key={i}>{finding}</li>
                ))}
              </ul>
            </div>
          )}

          {research.sources && (
            <div>
              <h4 className="font-medium text-gray-900 mb-2">
                Sources ({research.sources.length})
              </h4>
              <div className="space-y-2">
                {research.sources.slice(0, 3).map((source: any, i: number) => (
                  <div key={i} className="text-sm">
                    <a
                      href={source.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:underline font-medium"
                    >
                      {source.title}
                    </a>
                    <p className="text-gray-600 text-xs mt-1">
                      {source.snippet}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="text-xs text-gray-500">
            Articles analyzed: {research.articlesAnalyzed || 0} • Tokens used:{" "}
            {research.tokensUsed || 0}
          </div>
        </div>
      )}

      {research.status === "running" && (
        <div className="border-t pt-4">
          <div className="flex items-center gap-2 text-blue-600">
            <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
            <span>AI agent is researching...</span>
          </div>
        </div>
      )}

      {research.status === "failed" && research.error && (
        <div className="border-t pt-4">
          <div className="text-red-600 text-sm">Error: {research.error}</div>
        </div>
      )}
    </div>
  );
}
