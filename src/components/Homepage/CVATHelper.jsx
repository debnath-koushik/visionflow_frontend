import { useState } from "react";
import "./CVATHelper.css";
import FilterImageByLabels from "./FilterImageByLabels";
import TrainTestValidDivider from "./TrainTestValidDivider";
import VideoTrim from "./VideoTrim";
import FrameSplitingAndRename from "./FrameSplitingAndRename";

const viewComponents = {
  filterImageByLabels: FilterImageByLabels,
  trainTestValidDivider: TrainTestValidDivider,
  videoTrim: VideoTrim,
  frameSplitingAndRename: FrameSplitingAndRename,
};

function CVATHelper() {
  const [currentView, setCurrentView] = useState("home");

  const handleBack = () => {
    setCurrentView("home");
  };

  const handleViewChange = (view) => {
    setCurrentView(view);
  };

  const CurrentComponent = viewComponents[currentView];
  if (CurrentComponent) {
    return <CurrentComponent onBack={handleBack} />;
  }

  return (
    <div className="app">
      <h1 className="title"><span id="cvat">Vision</span><span id="helper">Flow</span></h1>

      <div className="tools-container">
        <div className="tool-card" onClick={() => handleViewChange("videoTrim")}>
          <div className="icon icon-image" data-tooltip="Trim and cut video to specific duration or remove unwanted parts">
            <img src="/logos/videotrimmericon.png" alt="Video Trim" />
          </div>
          <div className="label">VIDEO TRIM</div>
        </div>

        <div className="tool-card" onClick={() => handleViewChange("frameSplitingAndRename")}>
          <div className="icon icon-image-framesplit" data-tooltip="Uplaod the video in mp4 format and Enter the name that you want to give to the frames">
            <img src="/logos/framesplit.png" alt="Frame Split" />
          </div>
          <div className="label">FRAME SPLIT & RENAME</div>
        </div>

        <div className="tool-card" onClick={() => handleViewChange("filterImageByLabels")}>
          <div className="icon icon-image" data-tooltip="On the basis of labels, the images will be kept in to the folder and the remaining images will be removed">
            <img src="/logos/framefilter.png" alt="Filter Images" />
          </div>
          <div className="label">FILTER IMAGE BY LABELS</div>
        </div>

        <div className="tool-card" onClick={() => handleViewChange("trainTestValidDivider")}>
          <div className="icon icon-image" data-tooltip="Split dataset into train, test, and validation sets">
            <img src="/logos/foldersplit.png" alt="Folder Split" />
          </div>
          <div className="label">TRAIN TEST VALID SPLIT</div>
        </div>
      </div>
    </div>
  );
}

export default CVATHelper;
