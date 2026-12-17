/// <mls fileReference="_102040_/l2/molecules/groupselectfileforupload/ml-camera-capture.defs.ts" enhancement="_blank" />

// Do not change – automatically generated code.

export const group = 'groupSelectFileForUpload';
// Design-system axes this molecule candidates for (matched by the DS agent).
export const layoutConfig = {
  upload: "button",
  labelPlacement: "top",
  validation: "inline-below"
};

export const skill = `# Metadata
- TagName: groupselectfileforupload--ml-camera-capture

# Objective
Take a photo straight from the device camera — a receipt, a damage report, a delivery proof or a meter reading — and keep it as an image file for the page to upload. On phones and tablets it opens the native camera; on desktops it shows a live viewfinder with a shutter button. It follows the groupSelectFileForUpload contract: the value is the list of photo files.

# Responsibilities
- Show a large "Take photo" action (or the Trigger content), which becomes "Retake photo" in single mode and "Add photo" in multiple mode once there are photos.
- On touch devices, open the native camera through a capture file input.
- On desktops with camera access, show a live viewfinder with a shutter, a cancel (or done) button and, when more than one camera exists, a switch-camera button.
- Turn each capture into a JPEG file named with the capture date and time.
- In single mode, a new photo replaces the previous one and the viewfinder closes; in multiple mode the viewfinder stays open for more photos, showing the count, until done or the file limit is reached.
- Offer a "Choose from files" link, and accept dropped image files, for devices without a camera.
- When camera access is denied or no camera exists, say so and offer to choose a file instead.
- Show the photos as thumbnails, each with a remove button.
- Validate every file before adding it: it must be an image matching the accepted types, within the size limit and within the file count; rejected files are reported in a reject event with the reason.
- Show the label and helper when provided, and show an externally provided error instead of the helper.

# Constraints
- Never uploads: the page reads the files from the value and sends them.
- Only image files are ever added, whatever the accepted types allow.
- When disabled or loading, nothing opens and an open viewfinder is closed; loading shows a progress indicator in the action.
- The camera is released as soon as the viewfinder closes or the component leaves the page.
- Escape closes the viewfinder and returns focus to the action.

# Notes
- The viewfinder needs a secure page (HTTPS) and the user's permission; without them the component falls back to the file dialog.
- Photos are not resized: a large maximum size or none fits camera photos better.
- The viewfinder keeps a dark background in both themes, like any camera surface.`;
