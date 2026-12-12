package com.ajiramatch.service;

import org.springframework.stereotype.Service;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

/**
 * AI Matching Engine (skill based).
 * Match Score = (Matched Skills / Required Skills) * 100
 * Aliases: MySQL ~ SQL, JS ~ JavaScript, etc. (same rules as the browser version).
 */
@Service
public class MatchingService {

    private static final Map<String, String> ALIAS = Map.ofEntries(
            Map.entry("mysql", "sql"), Map.entry("postgresql", "sql"), Map.entry("postgres", "sql"),
            Map.entry("sql server", "sql"), Map.entry("mssql", "sql"), Map.entry("oracle", "sql"),
            Map.entry("js", "javascript"), Map.entry("node.js", "javascript"), Map.entry("nodejs", "javascript"),
            Map.entry("springboot", "spring boot"), Map.entry("spring", "spring boot"),
            Map.entry("ms excel", "excel"),
            Map.entry("html", "html/css"), Map.entry("css", "html/css"), Map.entry("html5", "html/css"),
            Map.entry("networks", "networking"), Map.entry("network", "networking"),
            Map.entry("problem-solving", "problem solving"), Map.entry("team work", "teamwork"),
            Map.entry("ui design", "ui/ux"), Map.entry("ux", "ui/ux"), Map.entry("ui", "ui/ux"));

    public String norm(String s) {
        String k = s == null ? "" : s.trim().toLowerCase(Locale.ROOT);
        return ALIAS.getOrDefault(k, k);
    }

    /** @return score 0..100 */
    public int score(List<String> required, List<String> have) {
        if (required == null || required.isEmpty()) return 0;
        Set<String> owned = new HashSet<>();
        if (have != null) for (String h : have) owned.add(norm(h));
        long matched = required.stream().filter(r -> owned.contains(norm(r))).count();
        return (int) Math.round(matched * 100.0 / required.size());
    }
}
