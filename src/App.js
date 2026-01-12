import React, { useState, useRef, useEffect } from "react";
import ForceGraph2D from "react-force-graph-2d";

function App() {
  const [file, setFile] = useState(null);
  const [graphData, setGraphData] = useState({ nodes: [], links: [] });
  const [formulaMap, setFormulaMap] = useState({});
  const [selectedNode, setSelectedNode] = useState(null);
  const [selectedFormula, setSelectedFormula] = useState("");
  const [upstream, setUpstream] = useState(new Set());
  const [downstream, setDownstream] = useState(new Set());

  const fgRef = useRef();

  // ---------- UPLOAD ----------
  const handleUpload = async () => {
    if (!file) return alert("Please select a file");

    const formData = new FormData();
    formData.append("file", file);

    const res = await fetch("http://127.0.0.1:5000/upload", {
      method: "POST",
      body: formData,
    });

    const data = await res.json();

    // store formulas
    const fm = {};
    (data.formulas || []).forEach((f) => {
      fm[f.id] = f.formula;
    });
    setFormulaMap(fm);

    // fixed grid layout
    const cols = 4;
    const cellW = 180;
    const cellH = 140;
    const offsetX = 200;
    const offsetY = 120;

    const arrangedNodes = data.nodes.map((n, i) => {
      const row = Math.floor(i / cols);
      const col = i % cols;

      return {
        ...n,
        x: offsetX + col * cellW,
        y: offsetY + row * cellH,
      };
    });

    setGraphData({
      nodes: arrangedNodes,
      links: data.links,
    });
  };

  // ---------- AUTOFIT ----------
  useEffect(() => {
    if (!fgRef.current || graphData.nodes.length === 0) return;

    setTimeout(() => {
      fgRef.current.zoomToFit(600, 60);
    }, 200);
  }, [graphData]);

  // ---------- DEPENDENCY FETCH ----------
  const fetchDependencies = async (node) => {
    const res = await fetch("http://127.0.0.1:5000/dependency_chain", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ node }),
    });

    const data = await res.json();
    setUpstream(new Set(data.upstream || []));
    setDownstream(new Set(data.downstream || []));
  };

  // ---------- NODE CLICK ----------
  const handleNodeClick = (node) => {
    setSelectedNode(node.id);
    setSelectedFormula(formulaMap[node.id] || "No formula found");
    fetchDependencies(node.id);

    if (fgRef.current) {
      fgRef.current.centerAt(node.x, node.y, 400);
      fgRef.current.zoom(1.2, 400);
    }
  };

  // ---------- NODE RENDER ----------
  const nodeCanvasObject = (node, ctx) => {
    ctx.fillStyle =
      node.id === selectedNode
        ? "red"
        : upstream.has(node.id)
        ? "orange"
        : downstream.has(node.id)
        ? "green"
        : "#4062ff";

    ctx.beginPath();
    ctx.arc(node.x, node.y, 7, 0, 2 * Math.PI);
    ctx.fill();

    ctx.fillStyle = "black";
    ctx.font = "11px Sans-Serif";
    ctx.fillText(node.id, node.x + 10, node.y + 4);
  };

  return (
    <div style={{ height: "100vh", display: "flex", flexDirection: "column" }}>
      
      {/* ---------- TOP NAVBAR ---------- */}
      <div
        style={{
          height: 60,
          background: "white",
          borderBottom: "1px solid #e5e7eb",
          boxShadow: "0 6px 18px rgba(0,0,0,0.05)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 18px",
        }}
      >
        <div style={{ fontSize: 18, fontWeight: 700 }}>
          🚀 AI-5 Formula Intelligence
        </div>
        <div style={{ opacity: 0.8, fontSize: 13 }}>
          Excel Dependency Visualizer
        </div>
      </div>

      {/* ---------- MAIN AREA ---------- */}
      <div
        style={{
          flex: 1,
          display: "flex",
          gap: 18,
          padding: 14,
          background: "linear-gradient(135deg, #eef2ff, #f8fafc)",
        }}
      >
        {/* ---------- LEFT PANEL ---------- */}
        <div
          style={{
            width: "23%",
            background: "white",
            borderRadius: 14,
            padding: 16,
            boxShadow: "0 8px 30px rgba(0,0,0,0.06)",
          }}
        >
          <h3>Upload & Inspect</h3>

          <input type="file" onChange={(e) => setFile(e.target.files[0])} />
          <button
            onClick={handleUpload}
            style={{
              marginLeft: 8,
              padding: "6px 12px",
              borderRadius: 8,
              border: "none",
              background: "#4c6ef5",
              color: "white",
              cursor: "pointer",
            }}
          >
            Upload
          </button>

          {selectedNode && (
            <div
              style={{
                marginTop: 12,
                padding: 12,
                background: "white",
                borderRadius: 12,
                border: "1px solid #e5e7eb",
              }}
            >
              <b>Cell:</b> {selectedNode}
              <br />
              <b>Formula:</b>
              <pre style={{ whiteSpace: "pre-wrap" }}>{selectedFormula}</pre>
            </div>
          )}
        </div>

        {/* ---------- GRAPH PANEL ---------- */}
        <div
          style={{
            width: "77%",
            height: "100%",
            background: "white",
            borderRadius: 16,
            boxShadow: "0 8px 30px rgba(0,0,0,0.06)",
          }}
        >
          {graphData.nodes.length > 0 && (
            <ForceGraph2D
              ref={fgRef}
              graphData={graphData}
              onNodeClick={handleNodeClick}
              nodeCanvasObject={nodeCanvasObject}
              linkDirectionalArrowLength={12}
              linkDirectionalArrowRelPos={0.9}
              linkWidth={1.4}
              linkColor={() => "black"}
              linkCurvature={0.1}
              warmupTicks={0}
              cooldownTicks={0}
              enableNodeDrag={false}
              minZoom={0.7}
              maxZoom={1.5}
            />
          )}
        </div>
      </div>
    </div>
  );
}

export default App;
