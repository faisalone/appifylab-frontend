import { type FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faGlobe, faImage, faPaperPlane } from "@fortawesome/free-solid-svg-icons";

type ComposerVisibility = "public" | "private";

export type ComposerPayload = {
  body: string;
  visibility: ComposerVisibility;
  imageFile: File | null;
  removeExistingImage: boolean;
};

type ComposerProps = {
  currentUserAvatar: string;
  currentUserName: string;
  submitLabel: string;
  placeholder: string;
  flat?: boolean;
  submitting?: boolean;
  initialBody?: string;
  initialVisibility?: ComposerVisibility;
  initialImageUrl?: string | null;
  onSubmit: (payload: ComposerPayload) => Promise<boolean> | boolean;
  onValidationError?: (message: string) => void;
  onCancel?: () => void;
};

export default function Composer({
  currentUserAvatar,
  currentUserName,
  submitLabel,
  placeholder,
  flat = false,
  submitting = false,
  initialBody = "",
  initialVisibility = "public",
  initialImageUrl = null,
  onSubmit,
  onValidationError,
  onCancel,
}: ComposerProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [body, setBody] = useState(initialBody);
  const [visibility, setVisibility] = useState<ComposerVisibility>(initialVisibility);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [removeExistingImage, setRemoveExistingImage] = useState(false);

  useEffect(() => {
    setBody(initialBody);
    setVisibility(initialVisibility);
    setImageFile(null);
    setRemoveExistingImage(false);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }, [initialBody, initialVisibility, initialImageUrl]);

  const selectedImagePreviewUrl = useMemo(() => {
    if (!imageFile) {
      return null;
    }

    return URL.createObjectURL(imageFile);
  }, [imageFile]);

  useEffect(() => {
    return () => {
      if (selectedImagePreviewUrl) {
        URL.revokeObjectURL(selectedImagePreviewUrl);
      }
    };
  }, [selectedImagePreviewUrl]);

  const hasExistingImage = Boolean(initialImageUrl) && !removeExistingImage && !imageFile;

  const resetComposer = () => {
    setBody("");
    setVisibility("public");
    setImageFile(null);
    setRemoveExistingImage(false);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const nextBody = body.trim();

    if (!nextBody && !imageFile && !hasExistingImage) {
      onValidationError?.("Please add post text or an image.");
      return;
    }

    const submitSucceeded = await onSubmit({
      body: nextBody,
      visibility,
      imageFile,
      removeExistingImage,
    });

    if (submitSucceeded) {
      resetComposer();
    }
  };

  const wrapperClassName = flat
    ? "_feed_inner_text_area _b_radious6 _composer_flat"
    : "_feed_inner_text_area _b_radious6 _mar_b16 _composer_panel";

  return (
    <div className={wrapperClassName}>
      <form className="_composer_form" onSubmit={handleSubmit}>
        <div className="_composer_text_wrap">
          <div className="_composer_head">
            <div className="_composer_identity">
              <img src={currentUserAvatar} alt="Profile" className="_composer_avatar" />
              <h4 className="_composer_name">{currentUserName}</h4>
            </div>
            <label className="_composer_privacy_wrap">
              <FontAwesomeIcon icon={faGlobe} className="_composer_privacy_icon" />
              <select
                className="_composer_privacy_select"
                value={visibility}
                onChange={(event) => setVisibility(event.target.value as ComposerVisibility)}
              >
                <option value="public">Public</option>
                <option value="private">Private</option>
              </select>
            </label>
          </div>

          <textarea
            className="_composer_textarea"
            placeholder={placeholder}
            value={body}
            onChange={(event) => setBody(event.target.value)}
          />

          <div className="_composer_inline_actions">
            <button
              type="button"
              className="_composer_inline_photo"
              disabled={submitting}
              onClick={() => fileInputRef.current?.click()}
            >
              <span className="_composer_photo_button_icon">
                <FontAwesomeIcon icon={faImage} />
              </span>
              Photo
            </button>
            <div className="_composer_inline_submit_wrap">
              {onCancel ? (
                <button
                  type="button"
                  className="_composer_inline_cancel"
                  disabled={submitting}
                  onClick={onCancel}
                >
                  Cancel
                </button>
              ) : null}
              <button type="submit" className="_composer_inline_post" disabled={submitting}>
                <FontAwesomeIcon className="_mar_img" icon={faPaperPlane} />
                <span>{submitLabel}</span>
              </button>
            </div>
          </div>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="d-none"
          onChange={(event) => {
            const selected = event.target.files && event.target.files[0] ? event.target.files[0] : null;
            setImageFile(selected);

            if (selected) {
              setRemoveExistingImage(Boolean(initialImageUrl));
            }
          }}
        />

        {selectedImagePreviewUrl ? (
          <div className="_composer_preview">
            <img src={selectedImagePreviewUrl} alt="Selected preview" className="_composer_preview_thumb" />
            <div className="_composer_preview_body">
              <p className="_composer_preview_name">{imageFile?.name ?? "Selected image"}</p>
            </div>
            <button
              type="button"
              className="_composer_preview_remove"
              onClick={() => {
                setImageFile(null);
                setRemoveExistingImage(false);

                if (fileInputRef.current) {
                  fileInputRef.current.value = "";
                }
              }}
            >
              Remove image
            </button>
          </div>
        ) : null}

        {hasExistingImage ? (
          <div className="_composer_preview _composer_preview_existing">
            <img src={initialImageUrl ?? ""} alt="Current image" className="_composer_preview_thumb" />
            <div className="_composer_preview_body">
              <p className="_composer_preview_name">Current image is attached</p>
            </div>
            <button
              type="button"
              className="_composer_preview_remove"
              onClick={() => setRemoveExistingImage(true)}
            >
              Remove current image
            </button>
          </div>
        ) : null}
      </form>
    </div>
  );
}
