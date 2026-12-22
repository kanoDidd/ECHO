import { createMemory } from './core.mjs';

// Sample annotations stay in memory and never enter IndexedDB.
export function examples(now = Date.now()) {
  return [
    [0, 'The science of color', 'https://cie.co.at/', 'Color in motion', 'Compare how a warm key light and a cooler background change the way a face reads.', 'Color perception depends on the light, the surface and the observer.', 'lighting, color'],
    [12, 'Color management in Blender', 'https://docs.blender.org/manual/en/latest/render/color_management.html', 'Color in motion', 'Try AgX on the highlights before the next export.', 'View transforms map scene-linear values to a display.', 'rendering, color'],
    [33, 'OpenColorIO', 'https://opencolorio.org/', 'Color in motion', 'Keep the same color pipeline across editing and compositing.', 'Color management for film production.', 'color, tools'],
    [55, 'A guide to digital cinema', 'https://www.oscars.org/science-technology/sci-tech-projects/aces', 'Color in motion', 'Start here for the ACES workflow.', 'A shared color framework for cinema and post-production.', 'film'],
    [1450, 'Recording a soundscape', 'https://www.nps.gov/subjects/sound/', 'Field recordings', 'Record the quiet parts of the location as well as the subject.', 'Field recording and listening in natural environments.', 'sound, film'],
    [1490, 'Finding sounds in the commons', 'https://freesound.org/', 'Field recordings', 'Check the license on each sound before using it in a film.', 'Audio clips and recordings.', 'sound'],
    [3200, 'The craft of readable type', 'https://fonts.google.com/knowledge', 'Type studies', 'Test the end credits on the smallest screen.', 'Typography and type design for the screen.', 'design'],
    [3218, 'Variable fonts on the web', 'https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Fonts/Variable_fonts', 'Type studies', 'Adjust weight without reloading font files.', 'Typography, variable fonts and design axes.', 'type'],
    [15000, 'Lighting for a night exterior', 'https://www.bfi.org.uk/', 'Color in motion', 'Keep a little warm light in the shadows.', 'Film lighting and color references.', 'lighting, film'],
    [19500, 'The Web Audio API', 'https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API', '', 'Try an audio meter in the browser.', 'Use Web Audio for a live sound level display.', 'audio, code'],
    [19522, 'Creative coding for artists', 'https://p5js.org/', '', 'Sketch a waveform for the opening shot.', 'JavaScript drawing and creative code.', 'code'],
    [30000, 'Ambient sounds of the world', 'https://aporee.org/maps/', 'Field recordings', 'Revisit the coastal recordings.', 'Sound maps and field recordings.', 'audio']
  ].map(([mins,title,url,trail,note,excerpt,tags],i) => ({
    ...createMemory({title,url,trail,note,excerpt,tags},undefined,new Date(now-mins*60000).toISOString()),
    id:'demo-'+i, starred:[0,4,8].includes(i)
  }));
}
