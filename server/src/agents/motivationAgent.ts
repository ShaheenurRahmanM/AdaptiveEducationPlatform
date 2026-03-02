import { callGroq } from './groqAgent';

export interface MotivationNudge {
    type: 'encouragement' | 'warning' | 'milestone';
    message: string;
    actionLabel?: string;
}

/**
 * MotivationAgent: Tracks consistency and generates personalized nudges 
 * to keep learners engaged and motivated.
 */
export async function generateMotivationNudge(
    userFirstName: string,
    streak: number,
    lastActivityDays: number,
    recentScore: number
): Promise<MotivationNudge> {
    const prompt = `
    You are an AI Learning Coach specialized in motivation and behavioral psychology.
    
    User Context:
    - Name: ${userFirstName}
    - Current Day Streak: ${streak}
    - Days since last activity: ${lastActivityDays}
    - Latest Quiz Score: ${recentScore}%

    Task:
    Generate a short, punchy, and highly motivating "nudge" message.
    - If streak is high (>3), celebrate it.
    - If user has been away (>2 days), use a gentle but firm "comeback" message.
    - If recent score was low (<60), provide encouraging support.
    - If recent score was high (>90), challenge them to keep the momentum.

    Output format: JSON only.
    {
      "type": "encouragement",
      "message": "...",
      "actionLabel": "Keep Going"
    }
    `;

    try {
        const response = await callGroq(prompt);
        const jsonMatch = response.match(/\{[\s\S]*\}/);
        if (!jsonMatch) throw new Error("Could not parse JSON from MotivationAgent response");

        return JSON.parse(jsonMatch[0]);
    } catch (error) {
        console.error("[MotivationAgent] Error:", error);
        return {
            type: 'encouragement',
            message: `Hey ${userFirstName}, ready to pick up where you left off?`,
            actionLabel: 'Resume Learning'
        };
    }
}
