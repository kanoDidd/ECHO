// On-device query expansion is explicit. Only the query goes to the built-in model.
const options = {expectedOutputs: [{type: 'text', languages: ['en']}]};
export async function expand(query, model = globalThis.LanguageModel) {
  if (!model || await model.availability(options) !== 'available') {
    throw new Error('No ready on-device language model. Standard search still works.');
  }
  const session = await model.create(options);
  try {
    const result = await session.prompt(
      'Give at most five closely related English search keywords for the following query. ' +
      'Return only keywords, separated by commas. Query: ' + query.slice(0, 350)
    );
    const words = result.match(/[\p{L}\p{N}]{2,32}/gu) || [];
    if (!words.length) throw new Error('No keywords returned.');
    return words.slice(0, 6).join(' ');
  } finally {
    session.destroy();
  }
}
