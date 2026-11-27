export default function SkillCloud({ skills = [], matchedSkills = [], missingSkills = [] }) {
  const matchedSet = new Set(matchedSkills.map(s => s.toLowerCase()));
  const missingSet = new Set(missingSkills.map(s => s.toLowerCase()));

  return (
    <div className="flex flex-wrap gap-2">
      {skills.map(skill => {
        const lower = skill.toLowerCase();
        let cls = 'bg-gray-100 text-gray-700';
        if (matchedSet.has(lower)) cls = 'bg-green-100 text-green-800';
        else if (missingSet.has(lower)) cls = 'bg-red-100 text-red-800';
        return (
          <span key={skill} className={`px-3 py-1 rounded-full text-xs font-medium ${cls}`}>
            {skill}
          </span>
        );
      })}
      {missingSkills.filter(s => !skills.map(sk => sk.toLowerCase()).includes(s.toLowerCase())).map(skill => (
        <span key={`miss-${skill}`} className="px-3 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800 line-through">
          {skill}
        </span>
      ))}
    </div>
  );
}
