const mermaidDiagram = {
  id: 'mermaid-diagram',
  name: 'Mermaid Diagram',
  category: 'diagrams',
  description: 'Create and preview Mermaid diagrams',
  inputs: [{ name: 'code', type: 'string' }],
  outputs: [{ name: 'code', type: 'string' }],
  mode: 'markdown',
  run: async (input) => {
    return { code: input.code || '' };
  }
};

module.exports = { mermaidDiagram };
