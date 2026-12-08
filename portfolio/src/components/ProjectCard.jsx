// src/components/ProjectCard.jsx
export default function ProjectCard({ project }) {
  return (
    <article className="card">
      <h3>{project.title}</h3>
      <p>{project.description}</p>
      <ul className="tags">
        {project.tech.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
      <a href={project.live} target="_blank" rel="noreferrer">Live demo</a>
      <a href={project.github} target="_blank" rel="noreferrer">GitHub</a>
    </article>
  );
}