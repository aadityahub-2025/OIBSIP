function SectionTitle({ eyebrow, title, description, align = "center" }) {
  const alignment = align === "left" ? "text-left" : "text-center";

  return (
    <div className={`max-w-2xl ${alignment} ${align === "left" ? "" : "mx-auto"}`}>
      {eyebrow && (
        <p className="mb-3 text-xs font-bold uppercase tracking-[0.28em] text-orange-500">
          {eyebrow}
        </p>
      )}
      <h2 className="font-display text-3xl font-bold leading-tight text-white sm:text-4xl md:text-5xl">
        {title}
      </h2>
      {description && (
        <p className="mt-4 leading-relaxed text-gray-400">{description}</p>
      )}
    </div>
  );
}

export default SectionTitle;