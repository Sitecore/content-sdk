'use client';
import React, { RefAttributes, forwardRef, useEffect } from 'react';
import { FieldMetadata, isFieldValueEmpty } from '@sitecore-content-sdk/core/layout';
import { isJavascriptUrl } from '@sitecore-content-sdk/core';
import { withFieldMetadata } from '../enhancers/withFieldMetadata';
import { withEmptyFieldEditingComponent } from '../enhancers/withEmptyFieldEditingComponent';
import { DefaultEmptyFieldEditingComponentText } from './DefaultEmptyFieldEditingComponents';
import { EditableFieldProps } from './sharedTypes';

/**
 * The interface for the Link field value.
 * @public
 */
export interface LinkFieldValue {
  [attributeName: string]: unknown;
  href?: string;
  className?: string;
  class?: string;
  title?: string;
  target?: string;
  text?: string;
  anchor?: string;
  querystring?: string;
  linktype?: string;
}

/**
 * The interface for the Link field.
 * @public
 */
export interface LinkField {
  value: LinkFieldValue;
}

/**
 * The interface for the Link component props.
 * @public
 */
export type LinkProps = EditableFieldProps<LinkProps> &
  React.AnchorHTMLAttributes<HTMLAnchorElement> &
  RefAttributes<HTMLAnchorElement> & {
    /** The link field data. */
    field: (LinkField | LinkFieldValue) & FieldMetadata;

    /**
     * Displays a link text ('description' in Sitecore) even when children exist
     */
    showLinkTextWithChildrenPresent?: boolean;
  };

/**
 * The Link component.
 * @param {LinkProps} props component props
 * @public
 */
export const Link: React.FC<LinkProps> = withFieldMetadata<LinkProps, HTMLAnchorElement>(
  withEmptyFieldEditingComponent<LinkProps, HTMLAnchorElement>(
    forwardRef<HTMLAnchorElement, LinkProps>(
      // eslint-disable-next-line no-unused-vars
      (
        { field, editable = true, showLinkTextWithChildrenPresent, href: hrefProp, ...otherProps },
        ref
      ) => {
        const children = otherProps.children as React.ReactNode;
        const dynamicField: LinkField | LinkFieldValue = field;
        const isEmptyField = isFieldValueEmpty(dynamicField);
        const link = !isEmptyField
          ? (dynamicField as LinkFieldValue).href
            ? (field as LinkFieldValue)
            : (dynamicField as LinkField).value
          : undefined;
        const anchor = link && link.linktype !== 'anchor' && link.anchor ? `#${link.anchor}` : '';
        const querystring = link?.querystring ? `?${link.querystring}` : '';
        const fieldHref = link ? `${link.href}${querystring}${anchor}` : undefined;
        const resolvedHref = hrefProp ?? fieldHref;
        const blockedHref =
          typeof resolvedHref === 'string' && isJavascriptUrl(resolvedHref)
            ? resolvedHref
            : undefined;

        useEffect(() => {
          if (blockedHref) {
            console.error(
              `Link blocked a javascript: URL ("${blockedHref}"). The link text is rendered without an href.`
            );
          }
        }, [blockedHref]);

        if (isEmptyField || !link) {
          return null;
        }

        const anchorAttrs: { [attr: string]: unknown } = {
          ...(blockedHref ? {} : { href: resolvedHref }),
          className: link.class,
          title: link.title,
          target: link.target,
        };

        if (anchorAttrs.target === '_blank' && !anchorAttrs.rel) {
          // information disclosure attack prevention keeps target blank site from getting ref to window.opener
          anchorAttrs.rel = 'noopener noreferrer';
        }

        const linkText =
          showLinkTextWithChildrenPresent || !children ? link.text || link.href : null;

        const element = React.createElement(
          'a',
          { ...anchorAttrs, ...otherProps, key: 'link', ref },
          linkText,
          children
        );

        return <React.Fragment>{element}</React.Fragment>;
      }
    ),
    { defaultEmptyFieldEditingComponent: DefaultEmptyFieldEditingComponentText, isForwardRef: true }
  ),
  true
);

Link.displayName = 'Link';
