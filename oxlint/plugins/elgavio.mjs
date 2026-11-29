// Rules oxlint has no native equivalent for, loaded through `jsPlugins` in base.json.
const directive = /^\s*(?:oxlint|eslint)-(?:disable|enable)(?:-next-line|-line)?(?=\s|$)/;
const reason = /\s--\s*\S/;

export default {
  meta: { name: 'elgavio' },
  rules: {
    'disable-reason': {
      meta: {
        type: 'suggestion',
        docs: { description: 'Require a reason after `--` on every disable comment.' },
        messages: {
          missing:
            'Say why this is disabled: `oxlint-disable-next-line <rule> -- <reason>`. A reason is what lets the next reader judge whether it still holds.',
        },
        schema: [],
      },
      create(context) {
        return {
          Program() {
            for (const comment of context.sourceCode.getAllComments()) {
              const text = comment.value;
              if (
                directive.test(text) &&
                !/^\s*(?:oxlint|eslint)-enable/.test(text) &&
                !reason.test(text)
              ) {
                context.report({ loc: comment.loc, messageId: 'missing' });
              }
            }
          },
        };
      },
    },
  },
};
