export const examples = [
	{
		id: "reports",
		title: "Reports and evidence",
		description:
			"Report a message from Discord’s context menu. Staff can claim the report, inspect history, dismiss it, delete the message or issue a strike. A case can include the original message, attachments and a snapshot, or an explanation when evidence is missing.",
	},
	{
		id: "review",
		title: "Strikes and ban review",
		description:
			"Staff choose a rule, severity and reason, then check the proposed outcome. Senior staff review escalated cases and choose whether to approve a ban or use a temporary timeout.",
	},
	{
		id: "files",
		title: "Case files and staff notes",
		description:
			"Staff can search by case number or member, review evidence, edit reasons, add information, resume unfinished cases and reopen or revoke decisions. Private notes can be added, edited and removed. The log also tracks actions taken directly in Discord.",
	},
	{
		id: "leak",
		title: "Leak cases and agreements",
		description:
			"Staff can preserve evidence before removing a post, decide what the member sees, request an explanation and send an agreement. The acceptance receipt records the wording, language and time. Staff can then unmute the member.",
	},
	{
		id: "member",
		title: "Member standing and notices",
		description:
			"Members can see their standing, active restrictions and recent cases, read reasons and shared evidence, choose a language, contact staff or follow a ban appeal link. A private inbox keeps notices accessible when direct messages fail.",
	},
	{
		id: "actions",
		title: "Direct actions",
		description:
			"Moderators can apply or end timeouts and mutes, kick, softban, ban or unban a member. They can also remove a message without saving it as case evidence.",
	},
	{
		id: "channel",
		title: "Channel controls",
		description:
			"Staff can clear messages, change slowmode, lock or unlock a channel and start or end a wider lockdown.",
	},
	{
		id: "rules",
		title: "Rules and announcements",
		description:
			"Staff can preview, publish and update rules in place, post reminders and send announcements. Members can look up a rule privately in English, Japanese, Korean or Traditional Chinese.",
	},
	{
		id: "settings",
		title: "Server settings and member data",
		description:
			"Server leads can configure permissions, protected members, mute roles, staff attribution, reusable reasons and wording. They can review and export a member’s stored data or erase selected categories.",
	},
	{
		id: "stats",
		title: "Team statistics",
		description:
			"Monthly summaries show case types, reports handled, median first response time and later revocations by moderator.",
	},
] as const;
