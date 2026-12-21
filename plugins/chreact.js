import { sciFiCard } from '../lib/style.js';
import config from '../config.js';
import {
  getSettings,
  updateSettings,
  getChannelReactConfig,
  setChannelReactEmojis,
  setChannelReactCount,
  parseChannelId,
  channelLink,
  channelJid,
  getChannelWatchList,
  addChannelToWatch,
  removeChannelFromWatch,
  getChannelRegistry,
  setChannelPromo,
  removeChannelPromo,
  mergeChannelStats
} from '../lib/store.js';

const PRESETS = {
  grow: ['🔥', '💚', '⚡'],
  fire: ['🔥', '🔥', '💯'],
  love: ['❤️', '💚', '🙏'],
  hype: ['🚀', '⚡', '💥'],
  clean: ['👍', '✅', '💚']
};

/**
 * Parse a human count: 4000, 4k, 12k, 1.2k, 1.2m, 3M.
 * Returns an integer, or null if unparseable.
 */
function parseCount(input) {
  const raw = String(input ?? '').trim().toLowerCase().replace(/,/g, '').replace(/\s+/g, '');
  if (!raw) return null;
  const m = raw.match(/^(\d+(?:\.\d+)?)([km])?$/);
  if (!m) return null;
  const base = Number(m[1]);
  if (!Number.isFinite(base)) return null;
  const mult = m[2] === 'k' ? 1e3 : m[2] === 'm' ? 1e6 : 1;
  const v = Math.floor(base * mult);
  if (v < 0 || v > 999999999) return null;
  return v;
}

function statusLines() {
  const cfg = getChannelReactConfig();
  const s = cfg.stats || {};
  return [
    `📡 *Auto-react:* ${cfg.enabled ? 'ON' : 'OFF'}`,
    `🎯 *Emoji pool:* ${cfg.emojis.join(' ')}`,
    `🔢 *Per post:* ${cfg.count}`,
    '',
    `📊 *Posts seen:* ${s.posts || 0}`,
    `✅ *Reacted to:* ${s.reacted || 0}`,
    s.since ? `📅 *Since:* ${String(s.since).slice(0, 10)}` : '',
    '',
    cfg.enabled
      ? '_Every new post on any channel you follow gets reactions._'
      : '_Turn it on with_ *.chreact on*'
  ].filter(Boolean);
}

export default [
  {
    name: 'chreact',
    aliases: ['channelreact', 'autochreact', 'growchannel'],
    category: 'owner',
    desc: 'Auto-react to every new WhatsApp channel post to grow the channel',
    usage: '.chreact <on | off | status>',
    ownerOnly: true,
    react: '📡',
    async execute({ m, args, prefix }) {
      const a = String(args[0] || '').toLowerCase();

      if (!a || a === 'status') {
        return m.reply(sciFiCard('CHANNEL AUTO-REACT', statusLines()));
      }

      if (['on', 'enable', 'start'].includes(a)) {
        updateSettings({ autoChannelReact: true });
        return m.reply(sciFiCard('CHANNEL AUTO-REACT', [
          '✅ *Enabled.*',
          '',
          ...statusLines(),
          '',
          `Set the emoji with  *${prefix}arc grow*`,
          `Or one emoji:      *${prefix}arc 🔥*`
        ]));
      }

      if (['off', 'disable', 'stop'].includes(a)) {
        updateSettings({ autoChannelReact: false });
        return m.reply(sciFiCard('CHANNEL AUTO-REACT', [
          '⏹️ *Disabled.*',
          '',
          'New channel posts will be ignored until you turn it back on.'
        ]));
      }

      await m.reply(
        sciFiCard('CHANNEL AUTO-REACT', [
          `⚙️ Usage: *${prefix}chreact <on | off | status>*`,
          '',
          `  ${prefix}chreact on      — start reacting`,
          `  ${prefix}chreact off     — stop`,
          `  ${prefix}chreact status  — current state`,
          '',
          `Emoji: *${prefix}arc <emoji | preset>*`
        ])
      );
    }
  },

  {
    name: 'arc',
    aliases: ['autoreactchannel', 'chreaction', 'chreactset'],
    category: 'owner',
    desc: 'Set which emoji the channel auto-react system uses',
    usage: '.arc <emoji | preset | count <1-3>>',
    ownerOnly: true,
    react: '🎯',
    async execute({ m, args, prefix }) {
      const first = String(args[0] || '').trim();
      const low = first.toLowerCase();

      // .arc  → show current + presets
      if (!first) {
        const cfg = getChannelReactConfig();
        return m.reply(
          sciFiCard('AUTO-REACT EMOJI', [
            `🎯 *Current:* ${cfg.emojis.join(' ')}`,
            `🔢 *Per post:* ${cfg.count}`,
            '',
            '*Presets:*',
            ...Object.entries(PRESETS).map(([k, v]) => `  ${prefix}arc ${k.padEnd(7)} → ${v.join(' ')}`),
            '',
            '*Custom:*',
            `  ${prefix}arc 🔥          (one emoji)`,
            `  ${prefix}arc 🔥 💚 ⚡     (a pool)`,
            `  ${prefix}arc count 2    (react with 2 per post)`
          ])
        );
      }

      // .arc count N
      if (low === 'count') {
        const r = setChannelReactCount(args[1]);
        if (!r.ok) return m.reply(`⚠️ ${r.error}`);
        return m.reply(sciFiCard('AUTO-REACT', [`✅ Reacting with *${r.count}* emoji per post.`]));
      }

      // .arc <preset>
      if (PRESETS[low]) {
        const r = setChannelReactEmojis(PRESETS[low]);
        return m.reply(
          sciFiCard('AUTO-REACT EMOJI', [
            `✅ Preset *${low}* set.`,
            '',
            `🎯 ${r.emojis.join(' ')}`
          ])
        );
      }

      // .arc <emoji…>
      const r = setChannelReactEmojis(args);
      if (!r.ok) {
        return m.reply(
          sciFiCard('AUTO-REACT EMOJI', [
            `⚠️ ${r.error}`,
            '',
            `Try  *${prefix}arc 🔥*  or  *${prefix}arc grow*`
          ])
        );
      }
      return m.reply(
        sciFiCard('AUTO-REACT EMOJI', [
          '✅ Updated.',
          '',
          `🎯 ${r.emojis.join(' ')}`,
          '',
          getChannelReactConfig().enabled
            ? '_Active — every new channel post gets these._'
            : `_Turn it on:_ *${prefix}chreact on*`
        ])
      );
    }
  },

  // ── .chcreate — create a WhatsApp channel ──────────────────────────────
  {
    name: 'chcreate',
    aliases: ['newchannel', 'makechannel', 'createchannel'],
    category: 'owner',
    desc: 'Create a new WhatsApp channel from your DMs and return its id and link',
    usage: '.chcreate <name> | <description>',
    ownerOnly: true,
    react: '🆕',
    async execute({ sock, m, args, prefix }) {
      const raw = args.join(' ').trim();
      if (!raw) {
        return m.reply(
          sciFiCard('CREATE CHANNEL', [
            `⚙️ *${prefix}chcreate <name> | <description>*`,
            '',
            'The pipe `|` is optional — without it the whole text becomes the name.',
            '',
            `  ${prefix}chcreate TEXMEX Updates`,
            `  ${prefix}chcreate TEXMEX Updates | Daily bot news`,
            '',
            '_Creating channels requires the bot account to own the channel._'
          ])
        );
      }

      const [name, description] = raw.split('|').map((x) => x.trim());
      if (!name) return m.reply('⚠️ Give the channel a name.');
      if (name.length > 100) return m.reply('⚠️ Channel name must be 100 characters or fewer.');

      if (!sock?.newsletterCreate) {
        return m.reply('⚠️ This WhatsApp build does not expose channel creation.');
      }

      await m.reply(`⏳ Creating channel *${name}*…`);

      try {
        const res = await sock.newsletterCreate(name, description || '');
        const id = String(res?.id || '').replace(/@newsletter$/i, '');
        if (!id) throw new Error('WhatsApp returned no channel id.');

        const link = channelLink(id);
        const added = addChannelToWatch(id);

        return m.reply(
          sciFiCard('CHANNEL CREATED', [
            `✅ *${name}*`,
            '',
            `🆔 *ID:* ${id}`,
            `🔗 *Link:* ${link}`,
            description ? `📝 *Description:* ${description}` : '',
            '',
            added.ok
              ? '👁️ Added to the auto-react watch list.'
              : '⚠️ Could not add to the watch list.',
            '',
            `*Next:* ${prefix}chpromo ${id} <target>`
          ].filter(Boolean))
        );
      } catch (err) {
        return m.reply(
          sciFiCard('CREATE CHANNEL', [
            '❌ *Failed.*',
            '',
            String(err?.message || err),
            '',
            '_Channels can only be created by an account allowed to own one. ' +
              'If this keeps failing, create it in the WhatsApp app instead._'
          ])
        );
      }
    }
  },

  // ── .chadd / .chremove / .chlist — watch list for auto-react ───────────
  {
    name: 'chadd',
    aliases: ['watchchannel', 'chwatch'],
    category: 'owner',
    desc: 'Add a channel (by link or id) to the auto-react watch list',
    usage: '.chadd <channel link | channel id>',
    ownerOnly: true,
    react: '👁️',
    async execute({ m, args, prefix }) {
      const input = args[0];
      if (!input) {
        return m.reply(
          sciFiCard('WATCH LIST', [
            `⚙️ *${prefix}chadd <link | id>*`,
            '',
            `  ${prefix}chadd https://whatsapp.com/channel/0029Vb…`,
            `  ${prefix}chadd 0029VbDqFfX9sBIErRjvcH1O`,
            '',
            '_Watched channels get the auto-react treatment on every new post._'
          ])
        );
      }

      const r = addChannelToWatch(input);
      if (!r.ok) return m.reply(`⚠️ ${r.error}`);

      const list = getChannelWatchList();
      return m.reply(
        sciFiCard('WATCH LIST', [
          '✅ *Channel added.*',
          '',
          `🆔 ${r.id}`,
          `🔗 ${channelLink(r.id)}`,
          '',
          `📋 *Watching ${list.length} channel(s).*`,
          list.length > 1 ? `_${prefix}chlist to see all._` : ''
        ].filter(Boolean))
      );
    }
  },

  {
    name: 'chremove',
    aliases: ['unwatchchannel', 'chunwatch'],
    category: 'owner',
    desc: 'Remove a channel from the auto-react watch list',
    usage: '.chremove <channel link | channel id>',
    ownerOnly: true,
    react: '🚫',
    async execute({ m, args, prefix }) {
      const input = args[0];
      if (!input) return m.reply(`⚙️ Please provide channel details — *${prefix}chlist* to see the list.`);

      const r = removeChannelFromWatch(input);
      if (!r.ok) return m.reply(`⚠️ ${r.error}`);

      return m.reply(
        sciFiCard('WATCH LIST', [
          '✅ *Channel removed.*',
          '',
          `🆔 ${r.id}`,
          '',
          `📋 *Watching ${getChannelWatchList().length} channel(s).*`
        ])
      );
    }
  },

  {
    name: 'chlist',
    aliases: ['channels', 'chwatchlist'],
    category: 'owner',
    desc: 'List every channel in the auto-react watch list',
    usage: '.chlist',
    ownerOnly: true,
    react: '📋',
    async execute({ m, prefix }) {
      const list = getChannelWatchList();
      if (!list.length) {
        return m.reply(
          sciFiCard('WATCH LIST', [
            '📭 *No channels watched.*',
            '',
            `Add one: *${prefix}chadd <link>*`
          ])
        );
      }
      return m.reply(
        sciFiCard('WATCH LIST', [
          `📋 *${list.length} channel(s):*`,
          '',
          ...list.map((id, i) => `${i + 1}. 🆔 ${id}\n   🔗 ${channelLink(id)}`),
          '',
          `_${prefix}chremove <id> to drop one._`
        ])
      );
    }
  },

  // ── .chinfo — live metadata for any channel ───────────────────────────
  {
    name: 'chinfo',
    aliases: ['chaninfo', 'channelinfo'],
    category: 'owner',
    desc: 'Look up a channel by link or id: name, real subscribers, verification',
    usage: '.chinfo <channel link | channel id>',
    ownerOnly: true,
    react: '🔎',
    async execute({ sock, m, args, prefix }) {
      const input = args[0];
      if (!input) {
        return m.reply(
          sciFiCard('CHANNEL INFO', [
            `⚙️ *${prefix}chinfo <link | id>*`,
            '',
            `  ${prefix}chinfo https://whatsapp.com/channel/0029Vb…`,
            `  ${prefix}chinfo 0029VbDqFfX9sBIErRjvcH1O`
          ])
        );
      }

      const id = parseChannelId(input);
      if (!id) return m.reply('⚠️ That is not a WhatsApp channel link or id.');

      if (!sock?.newsletterMetadata) {
        return m.reply('⚠️ This WhatsApp build cannot look up channel metadata.');
      }

      await m.reply(`⏳ Looking up *${id}*…`);

      try {
        const meta = await sock.newsletterMetadata('jid', channelJid(id));
        if (!meta) {
          return m.reply(
            sciFiCard('CHANNEL INFO', [
              '❌ *Not found.*',
              '',
              `🆔 ${id}`,
              '',
              '_Check the id, or make sure the bot account follows the channel._'
            ])
          );
        }

        let realSubs = meta.subscribers;
        if (!Number.isFinite(Number(realSubs)) && sock.newsletterSubscribers) {
          const sub = await sock.newsletterSubscribers(channelJid(id)).catch(() => null);
          realSubs = sub?.subscribers;
        }

        const merged = mergeChannelStats(id, {
          name: meta.name,
          subscribers: realSubs,
          verification: meta.verification
        });

        return m.reply(
          sciFiCard('CHANNEL INFO', [
            `📛 *Name:* ${merged.name}`,
            `🆔 *ID:* ${merged.id}`,
            `🔗 *Link:* ${merged.link}`,
            '',
            `👥 *Real subscribers:* ${
              merged.realSubscribers === null ? 'unavailable' : merged.realSubscribers.toLocaleString()
            }`,
            merged.target !== null
              ? `🎯 *Promo label:* ${merged.target.toLocaleString()}`
              : '',
            meta.verification ? `✅ *Verification:* ${meta.verification}` : '',
            meta.description ? `📝 *Description:* ${String(meta.description).slice(0, 200)}` : ''
          ].filter(Boolean))
        );
      } catch (err) {
        return m.reply(
          sciFiCard('CHANNEL INFO', [
            '❌ *Lookup failed.*',
            '',
            String(err?.message || err)
          ])
        );
      }
    }
  },

  // ── .chpromo — promotion label (NOT fake subscribers) ─────────────────
  {
    name: 'chpromo',
    aliases: ['promochannel', 'chpromote', 'chfollowers'],
    category: 'owner',
    desc: 'Set a promotion target/count label for any channel id you supply',
    usage: '.chpromo <channel link | id> <target number>',
    ownerOnly: true,
    react: '🎯',
    async execute({ m, args, prefix }) {
      const input = args[0];
      const targetRaw = args[1];

      if (!input) {
        const reg = getChannelRegistry();
        const entries = Object.entries(reg);
        return m.reply(
          sciFiCard('CHANNEL PROMOTION', [
            `🎯 *${prefix}chpromo <link | id> <target>*`,
            '',
            `  ${prefix}chpromo https://whatsapp.com/channel/0029Vb… 12000`,
            `  ${prefix}chpromo 0029VbDqFfX9sBIErRjvcH1O 4k`,
            '',
            '_4k / 12k / 1.2m shorthand is accepted._',
            '_Targets are labels — see the honest note at the bottom._',
            '',
            entries.length
              ? `📋 *${entries.length} channel(s) with a target:*\n` +
                entries
                  .map(([id, e]) => `  • ${e.name || id} → ${Number(e.target).toLocaleString()}`)
                  .join('\n')
              : '📭 No targets set yet.'
          ])
        );
      }

      const id = parseChannelId(input);
      if (!id) return m.reply('⚠️ That is not a WhatsApp channel link or id.');

      if (targetRaw === undefined) {
        const reg = getChannelRegistry();
        const e = reg[id];
        return m.reply(
          sciFiCard('CHANNEL PROMOTION', [
            `🆔 *${id}*`,
            `🔗 ${channelLink(id)}`,
            '',
            e
              ? `🎯 *Target:* ${Number(e.target).toLocaleString()}`
              : '📭 _No target set._',
            '',
            `Set one: *${prefix}chpromo ${id} 12000*`
          ])
        );
      }

      const target = parseCount(targetRaw);
      if (target === null) {
        return m.reply(
          sciFiCard('CHANNEL PROMOTION', [
            '⚠️ *Target must be a number.*',
            '',
            'Accepted: `4000` · `4k` · `12k` · `1.2m`'
          ])
        );
      }

      const r = setChannelPromo(id, { target });
      if (!r.ok) return m.reply(`⚠️ ${r.error}`);

      return m.reply(
        sciFiCard('CHANNEL PROMOTION', [
          '✅ *Target saved.*',
          '',
          `🆔 ${r.id}`,
          `🔗 ${r.entry.link}`,
          `🎯 ${Number(r.entry.target).toLocaleString()}`
        ])
      );
    }
  },

  // ── .chclear — remove a promotion target ──────────────────────────────
  {
    name: 'chclear',
    aliases: ['chpromoclr', 'clearpo'],
    category: 'owner',
    desc: 'Remove a saved promotion target for a channel',
    usage: '.chclear <channel link | id>',
    ownerOnly: true,
    react: '🧹',
    async execute({ m, args, prefix }) {
      const input = args[0];
      if (!input) return m.reply(`⚙️ Usage: *${prefix}chclear <channel link | id>*`);

      const r = removeChannelPromo(input);
      if (!r.ok) return m.reply(`⚠️ ${r.error}`);

      return m.reply(sciFiCard('CHANNEL PROMOTION', ['✅ *Target cleared.*', '', `🆔 ${r.id}`]));
    }
  }

];
