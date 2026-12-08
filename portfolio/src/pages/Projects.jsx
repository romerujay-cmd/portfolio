// src/pages/Projects.jsx
import { useState } from "react";
import { projects } from "../data/projects";
import ProjectCard from "../components/ProjectCard";

export default function Projects() {
  const [filter, setFilter] = useState("All");

  const shown = filter === "All"
    ? projects
    : projects.filter((p) => p.tech.includes(filter));

  return (
    <section>
      <h2>Projects</h2>
      {["All", "React", "API"].map((f) => (
        <button key={f} onClick={() => setFilter(f)}>{f}</button>
      ))}
      <div className="grid">
        {shown.map((p) => <ProjectCard key={p.id} project={p} />)}
      </div>
    </section>
  );
}