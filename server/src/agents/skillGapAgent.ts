import { callGroq } from './groqAgent';

export interface SkillGap {
    topic: string;
    gapDescription: string;
    missingPrerequisites: string[];
    priority: 'high' | 'medium' | 'low';
}

/**
 * SkillGapAgent: Detects missing prerequisites and conceptual gaps 
 * by comparing the learner profile against target curriculum goals.
 */
export async function detectSkillGaps(
    targetTopic: string,
    learnerStrengths: string[],
    learnerWeaknesses: string[]
): Promise<SkillGap[]> {
    const prompt = `
    You are an AI Skill Gap Analysis specialist. 
    A learner wants to study the topic: "${targetTopic}".
    
    Learner Profile:
    - Strengths: ${learnerStrengths.join(', ') || 'None identified yet'}
    - Weaknesses: ${learnerWeaknesses.join(', ') || 'None identified yet'}

    Your task:
    1. Identify what fundamental concepts or prerequisites are required for "${targetTopic}".
    2. Compare these requirements against the learner's profile.
    3. Determine exactly which "gaps" exist that might hinder their progress.
    4. Provide clear, actionable descriptions of these gaps.

    Output format: JSON only.
    [
      {
        "topic": "Prerequisite Concept",
        "gapDescription": "Why this is a gap for THIS learner based on their profile.",
        "missingPrerequisites": ["Concept A", "Concept B"],
        "priority": "high"
      }
    ]
    `;

    try {
        const response = await callGroq(prompt);
        const jsonMatch = response.match(/\[[\s\S]*\]/);
        if (!jsonMatch) throw new Error("Could not parse JSON from SkillGapAgent response");

        return JSON.parse(jsonMatch[0]);
    } catch (error) {
        console.error("[SkillGapAgent] Error:", error);
        return [];
    }
}
