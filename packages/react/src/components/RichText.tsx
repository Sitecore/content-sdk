'use client';
import React, { ForwardedRef, forwardRef, useMemo } from 'react';
import { withFieldMetadata } from '../enhancers/withFieldMetadata';
import { withEmptyFieldEditingComponent } from '../enhancers/withEmptyFieldEditingComponent';
import { DefaultEmptyFieldEditingComponentText } from './DefaultEmptyFieldEditingComponents';
import { EditableFieldProps } from './sharedTypes';
import { FieldMetadata, isFieldValueEmpty } from '@sitecore-content-sdk/core/layout';
import { omitJavascriptUrls } from '@sitecore-content-sdk/core/tools';
import { useOmittedJavascriptUrlLog } from './use-omitted-javascript-url-log';

/**
 * The interface for the RichText field.
 * @public
 */
export interface RichTextField extends FieldMetadata {
  value?: string;
}

/**
 * The interface for the RichText component props.
 * @public
 */
export interface RichTextProps extends EditableFieldProps<RichTextProps> {
  [htmlAttributes: string]: unknown;
  /** The rich text field data. */
  field?: RichTextField;
  /**
   * The HTML element that will wrap the contents of the field.
   * @default <div />
   */
  tag?: string;
}

/**
 * The RichText component.
 * @param {RichTextProps} props component props
 * @public
 */
export const RichText: React.FC<RichTextProps> = withFieldMetadata<RichTextProps>(
  withEmptyFieldEditingComponent<RichTextProps>(
    forwardRef(
      (
        // eslint-disable-next-line no-unused-vars
        { field, tag = 'div', editable = true, ...otherProps }: RichTextProps,
        ref: ForwardedRef<HTMLElement>
      ) => {
        const html = field?.value;
        const { dangerouslySetInnerHTML, omittedUrls } = useMemo(() => {
          if (typeof html !== 'string' || html === '') {
            return { dangerouslySetInnerHTML: undefined, omittedUrls: [] };
          }

          const result = omitJavascriptUrls(html);
          return {
            dangerouslySetInnerHTML: result.html !== '' ? { __html: result.html } : undefined,
            omittedUrls: result.omittedUrls,
          };
        }, [html]);

        useOmittedJavascriptUrlLog(omittedUrls);

        if (isFieldValueEmpty(field) || !dangerouslySetInnerHTML) {
          return null;
        }

        const htmlProps = {
          dangerouslySetInnerHTML,
          ref,
          suppressHydrationWarning: field.metadata ? true : undefined,
          ...otherProps,
        };

        return React.createElement(tag || 'div', htmlProps);
      }
    ),
    { defaultEmptyFieldEditingComponent: DefaultEmptyFieldEditingComponentText, isForwardRef: true }
  ),
  true
);

RichText.displayName = 'RichText';
