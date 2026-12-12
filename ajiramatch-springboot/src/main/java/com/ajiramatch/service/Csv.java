package com.ajiramatch.service;

import java.util.ArrayList;
import java.util.List;

/** Helpers for storing skill lists as comma separated text. */
public final class Csv {
    private Csv() {}

    public static List<String> split(String s) {
        List<String> out = new ArrayList<>();
        if (s == null || s.isBlank()) return out;
        for (String p : s.split(",")) {
            String v = p.trim();
            if (!v.isEmpty()) out.add(v);
        }
        return out;
    }

    public static String join(List<String> list) {
        return list == null ? "" : String.join(",", list);
    }

    /** Trim, remove commas, drop duplicates (case-insensitive), limit sizes. */
    public static List<String> clean(List<String> in) {
        List<String> out = new ArrayList<>();
        if (in == null) return out;
        for (String raw : in) {
            if (raw == null) continue;
            String v = raw.replace(",", " ").trim();
            if (v.isEmpty()) continue;
            if (v.length() > 50) v = v.substring(0, 50);
            final String check = v;
            if (out.stream().noneMatch(x -> x.equalsIgnoreCase(check))) out.add(v);
            if (out.size() >= 30) break;
        }
        return out;
    }
}
