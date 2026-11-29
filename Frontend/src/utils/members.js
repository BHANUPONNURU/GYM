export const getMemberName = (member) => member?.name || [member?.firstName, member?.lastName].filter(Boolean).join(' ') || `Member #${member?.memberId ?? '—'}`
