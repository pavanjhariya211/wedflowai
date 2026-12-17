// Browsers: download the text as a file. Nothing leaves the device.
export async function saveTextFile(name: string, text: string) {
 const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
 const link = document.createElement('a');
 link.href = url; link.download = name; link.rel = 'noopener';
 document.body.appendChild(link); link.click(); link.remove();
 setTimeout(() => URL.revokeObjectURL(url), 1000);
}
