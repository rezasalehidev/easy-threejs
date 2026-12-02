import * as React from 'react';
import { useModel } from '../reactContext.js';
import type {
  ModelSource,
  ModelViewerProps,
  OrbitControlsOptions,
  ThreeCanvasProps,
} from '../types.js';

interface ModelContentProps {
  source: ModelSource | null | undefined;
  autoFit: boolean;
  centerModel: boolean;
  normalizeSize?: number;
  autoPlayAnimation?: boolean | string | number;
  onModelLoad?: ModelViewerProps['onModelLoad'];
  onModelError?: ModelViewerProps['onModelError'];
  onStatusChange: (loading: boolean) => void;
}

function ModelContent({
  source,
  autoFit,
  centerModel,
  normalizeSize,
  autoPlayAnimation,
  onModelLoad,
  onModelError,
  onStatusChange,
}: ModelContentProps): null {
  const { loading } = useModel(source, {
    center: centerModel,
    targetSize: normalizeSize,
    autoPlayAnimation,
    addToScene: true,
    fitCamera: autoFit,
    onLoad: onModelLoad,
    onError: onModelError,
  });

  React.useEffect(() => {
    onStatusChange(loading);
  }, [loading, onStatusChange]);

  return null;
}

function mergeOrbitControls(
  controls: ThreeCanvasProps['controls'],
  autoRotate: boolean
): OrbitControlsOptions | boolean {
  if (controls === false) {
    return false;
  }
  if (controls === true || controls === undefined) {
    return { enabled: true, autoRotate };
  }
  return {
    ...controls,
    autoRotate: controls.autoRotate ?? autoRotate,
  };
}

/** Factory that builds the cross-platform `<ModelViewer>` over a platform `<ThreeCanvas>`. */
export function createModelViewer<TStyle = unknown>(
  CanvasComponent: React.ComponentType<ThreeCanvasProps<TStyle>>
): React.ComponentType<ModelViewerProps<TStyle>> {
  function ModelViewer(props: ModelViewerProps<TStyle>): React.ReactElement {
    const {
      source,
      autoRotate = false,
      autoFit = true,
      centerModel = true,
      normalizeSize = 2.4,
      autoPlayAnimation = true,
      loadingFallback = null,
      controls,
      onModelLoad,
      onModelError,
      ...canvasProps
    } = props;

    const [isLoading, setIsLoading] = React.useState(Boolean(source));
    const mergedControls = React.useMemo(
      () => mergeOrbitControls(controls, autoRotate),
      [controls, autoRotate]
    );

    return (
      <>
        <CanvasComponent {...canvasProps} controls={mergedControls}>
          <ModelContent
            source={source}
            autoFit={autoFit}
            centerModel={centerModel}
            normalizeSize={normalizeSize}
            autoPlayAnimation={autoPlayAnimation}
            onModelLoad={onModelLoad}
            onModelError={onModelError}
            onStatusChange={setIsLoading}
          />
        </CanvasComponent>
        {isLoading ? loadingFallback : null}
      </>
    );
  }

  ModelViewer.displayName = 'ModelViewer';
  return ModelViewer;
}
