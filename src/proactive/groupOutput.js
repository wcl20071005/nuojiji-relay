// 群聊后台主动发言（App 注册时 kind:'group'）：AI 一次输出多位成员的 JSON Lines
//   {"n":"成员名","t":"text","c":"..."} / {"n":"...","t":"reply","quote":"...","c":"..."} / voice / sticker / image / state / react
// 这里只做两件事（后端零话术）：
//   - 拆成「谁说了什么」气泡：追加进后端滑窗（下次 tick 看得到自己刚聊过的）+ 逐条推送
//   - 旁白 / 表情回应 / 系统通知不推送、不进滑窗
// 写进聊天记录、配图、贴图全在手机端排水时按 App 自己的群聊解析做。

const BODY_BY_TYPE = {
    voice: '[语音消息]',
    sticker: '[表情]',
    image: '[图片]',
    sim_img: '[图片]',
    video: '[视频]',
};

/** @returns {Array<{ name: string, text: string }>} */
export function extractGroupBubbles(content) {
    if (!content || typeof content !== 'string') return [];
    const out = [];
    for (const raw of content.split('\n')) {
        const line = raw.trim();
        if (!line.startsWith('{')) continue;
        let obj;
        try { obj = JSON.parse(line); } catch { continue; }
        if (!obj || typeof obj !== 'object') continue;
        const name = typeof obj.n === 'string' ? obj.n.trim() : '';
        if (!name) continue; // 系统通知（{"system":...}）/ 没署名的行不算任何成员的发言
        const t = obj.t;
        if (t === 'text' || t === 'reply') {
            const text = typeof obj.c === 'string' ? obj.c.trim() : '';
            if (text) out.push({ name, text });
        } else if (BODY_BY_TYPE[t]) {
            out.push({ name, text: BODY_BY_TYPE[t] });
        }
        // state（旁白）/ react（表情回应）/ 其他隐藏类型：不推送、不进滑窗
    }
    return out;
}
